package com.vaultspec.authenticator.backup

import android.content.Context
import android.util.Base64
import com.google.gson.Gson
import com.vaultspec.authenticator.cloud.CloudApi
import com.vaultspec.authenticator.cloud.CloudException
import com.vaultspec.authenticator.crypto.MasterKeyManager
import com.vaultspec.authenticator.crypto.VaultCrypto
import com.vaultspec.authenticator.data.model.BackupParams
import com.vaultspec.authenticator.data.model.BackupPayload
import com.vaultspec.authenticator.data.model.OtpAccount
import com.vaultspec.authenticator.data.prefs.AppPreferencesManager
import com.vaultspec.authenticator.data.repository.TokenRepository
import com.vaultspec.authenticator.data.repository.VaultRepository
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.security.MessageDigest
import java.time.Instant
import java.time.format.DateTimeFormatter
import javax.crypto.Mac
import javax.crypto.SecretKey
import javax.crypto.spec.SecretKeySpec
import javax.inject.Inject
import javax.inject.Singleton

/** The account already holds backups made by another vault; uploading would replace them. */
class ExistingCloudBackupException : Exception("This account already has a cloud backup made with a different vault password.")

/** The newest backup was made with another key, so this device can't read it. */
class OtherVaultPasswordException : Exception(
    "Your other device's backup uses a different key. Turn Auto-sync off and on again and enter your vault password."
)

/** Turning on Auto-sync: this vault password doesn't open the backup from the user's other devices. */
class DifferentVaultPasswordException : Exception(
    "This vault password doesn't open the backup from your other device. Use the same vault password on every device you sync."
)

/**
 * Encrypted backups in the user's VaultSpec account.
 *
 * Backups are encrypted with a key derived from the vault password. The password itself is never
 * stored, so the derived key and its salt are kept in the encrypted preferences; that lets
 * automatic backups run after a biometric unlock. Changing the vault password derives a new key,
 * and the server drops every backup made with the old one (see [keyId]).
 *
 * With Auto-sync on, a device also syncs through the newest backup: before uploading, when the vault opens and
 * while the app is in front, it fetches that backup and merges it with its own accounts (see [merge]), so an
 * account added or deleted on one device reaches the others. With it off, the device only backs up.
 */
@Singleton
class CloudBackupManager @Inject constructor(
    @ApplicationContext private val context: Context,
    private val api: CloudApi,
    private val prefs: AppPreferencesManager,
    private val backupManager: BackupManager,
    private val restoreManager: RestoreManager,
    private val vaultRepository: VaultRepository,
    private val tokenRepository: TokenRepository,
    private val masterKeyManager: MasterKeyManager,
) {
    private val gson = Gson()
    private val uploadLock = Mutex()
    private val syncLock = Mutex()

    val isEnabled: Boolean
        get() = prefs.cloudBackupEnabled && prefs.cloudKey != null && api.isSignedIn

    val isSyncEnabled: Boolean
        get() = isEnabled && prefs.cloudSyncEnabled

    /** Why the last automatic sync failed, if it did; shown in Settings. */
    @Volatile var lastSyncError: String? = null
        private set

    /**
     * Turns cloud backup on.
     *
     * If the account already has a backup made with the same vault password (another device of the same person),
     * this device takes that backup's key and syncs with it.
     *
     * @throws IllegalArgumentException if [vaultPassword] is wrong
     * @throws ExistingCloudBackupException if the account has a backup made with a different vault password and
     *   [replaceExisting] is false: uploading would delete it
     */
    suspend fun enable(vaultPassword: String, replaceExisting: Boolean = false) = withContext(Dispatchers.IO) {
        try {
            masterKeyManager.unlockWithPassword(context, vaultPassword)
        } catch (e: Exception) {
            throw IllegalArgumentException("Incorrect vault password")
        }
        val latest = if (replaceExisting) null else api.latestBackup()
        if (latest != null) {
            val payload = restoreManager.parsePayload(latest.payload)
            val key = VaultCrypto.deriveKeyFromPassword(vaultPassword, BackupManager.hexToBytes(payload.params.salt))
            if (runCatching { restoreManager.decryptPayload(payload, key) }.isFailure) throw ExistingCloudBackupException()
            prefs.cloudSalt = payload.params.salt
            prefs.cloudKey = Base64.encodeToString(key.encoded, Base64.NO_WRAP)
            forgetSyncState()
            prefs.cloudBackupEnabled = true
            sync()
            return@withContext
        }
        deriveKey(vaultPassword)
        forgetSyncState()
        prefs.cloudBackupEnabled = true
        upload()
    }

    /** Stops backing up from this device. Backups already in the cloud are left alone. */
    fun disable() {
        prefs.cloudBackupEnabled = false
        prefs.cloudBackupPending = false
        prefs.cloudKey = null
        prefs.cloudSalt = null
        prefs.cloudSyncEnabled = false
        forgetSyncState()
    }

    /**
     * Turns Auto-sync on, turning backup on too if needed.
     *
     * Devices that turned backup on separately each made their own key, so another device's backup can't be read
     * with this one's. The vault password fixes that: this device takes the key of the backup already in the
     * account, which needs the same vault password on every device.
     *
     * @throws IllegalArgumentException if [vaultPassword] is wrong
     * @throws DifferentVaultPasswordException if it doesn't open the backup from the other devices
     */
    suspend fun enableSync(vaultPassword: String) = withContext(Dispatchers.IO) {
        try {
            masterKeyManager.unlockWithPassword(context, vaultPassword)
        } catch (e: Exception) {
            throw IllegalArgumentException("Incorrect vault password")
        }
        check(api.isSignedIn) { "Sign in to VaultSpec Cloud first" }
        val latest = api.latestBackup()
        val ownSalt = prefs.cloudSalt
        if (latest != null) {
            if (ownSalt == null || prefs.cloudKey == null || latest.keyId != keyId(ownSalt)) {
                val payload = restoreManager.parsePayload(latest.payload)
                val key = VaultCrypto.deriveKeyFromPassword(vaultPassword, BackupManager.hexToBytes(payload.params.salt))
                if (runCatching { restoreManager.decryptPayload(payload, key) }.isFailure) throw DifferentVaultPasswordException()
                prefs.cloudSalt = payload.params.salt
                prefs.cloudKey = Base64.encodeToString(key.encoded, Base64.NO_WRAP)
            }
        } else if (ownSalt == null || prefs.cloudKey == null) {
            deriveKey(vaultPassword)
        }
        forgetSyncState()
        prefs.cloudBackupEnabled = true
        prefs.cloudSyncEnabled = true
        lastSyncError = null
        sync()
    }

    /** Back to backing up only. Changes made on other devices stop arriving here. */
    fun disableSync() {
        prefs.cloudSyncEnabled = false
        lastSyncError = null
    }

    /** Syncs now (which uploads if anything changed) and reports failures to the caller. */
    suspend fun backupNow() = withContext(Dispatchers.IO) {
        check(isEnabled) { "Cloud backup is off" }
        sync()
    }

    // ── Syncing ──

    /**
     * Fetches the newest backup, merges it into the vault and uploads the result if it differs from that backup.
     * Does nothing while cloud backup is off or the vault is locked. One sync runs at a time.
     */
    suspend fun sync() = withContext(Dispatchers.IO) {
        if (!isEnabled) return@withContext
        val masterKey = vaultRepository.masterKey ?: return@withContext
        syncLock.withLock {
            try {
                if (isSyncEnabled) syncOnce(masterKey) else upload()
                prefs.cloudBackupPending = false
                lastSyncError = null
            } catch (e: OtherVaultPasswordException) {
                lastSyncError = e.message
                throw e
            } catch (e: CloudException) {
                // Signed out remotely (password reset, account deleted): stop trying
                if (e.code == "unauthorized") disable() else prefs.cloudBackupPending = true
                lastSyncError = e.message
                throw e
            } catch (e: Exception) {
                prefs.cloudBackupPending = true
                lastSyncError = e.message
                throw e
            }
        }
    }

    private suspend fun syncOnce(masterKey: SecretKey) {
        val saltHex = prefs.cloudSalt ?: throw IllegalStateException("Cloud backup is off")
        val keyBytes = Base64.decode(prefs.cloudKey ?: throw IllegalStateException("Cloud backup is off"), Base64.NO_WRAP)
        val key = VaultCrypto.keyFromBytes(keyBytes.copyOf())
        val print = { identity: String -> fingerprint(identity, keyBytes) }
        try {
            val local = localAccounts(masterKey)
            val base = prefs.cloudSyncBase

            val latest = api.latestBackup()
            var remotePrints: Set<String>? = null
            if (latest != null && latest.id != prefs.cloudSeenBackupId) {
                if (latest.keyId != keyId(saltHex)) throw OtherVaultPasswordException()
                val payload = restoreManager.parsePayload(latest.payload)
                val remote = restoreManager.decryptPayload(payload, key)
                val remoteIds = remote.map { identity(it.issuer, it.accountName, it.secret) }
                val (kept, incoming) = merge(local.map { it.second }, remoteIds, base, print, deletes = payload.sync == true)
                val deleted = local.filter { it.second !in kept }
                if (deleted.isNotEmpty() || incoming.isNotEmpty()) {
                    // The vault changed while the backup downloaded: leave it, the change starts another sync
                    if (localAccounts(masterKey).map { it.second } != local.map { it.second }) return
                    deleted.forEach { tokenRepository.deleteToken(it.first) }
                    incoming.forEach { id -> tokenRepository.addAccount(remote[remoteIds.indexOf(id)]) }
                }
                remotePrints = remoteIds.map(print).toSet()
            }
            if (latest != null) prefs.cloudSeenBackupId = latest.id

            val mergedPrints = localAccounts(masterKey).map { print(it.second) }.toSet()
            val upToDate = latest != null && (remotePrints?.let { it == mergedPrints } ?: (mergedPrints == base))
            if (!upToDate) upload() else prefs.cloudSyncBase = mergedPrints
        } finally {
            VaultCrypto.zeroize(keyBytes)
        }
    }

    /** The vault's accounts with their identities, in list order. */
    private suspend fun localAccounts(masterKey: SecretKey) = tokenRepository.getAll().map { entry ->
        entry to identity(entry.issuer, entry.accountName, tokenRepository.decryptSecret(entry, masterKey))
    }

    private fun forgetSyncState() {
        prefs.cloudSeenBackupId = null
        prefs.cloudSyncBase = emptySet()
    }

    /**
     * Re-keys cloud backups after the vault password changed and uploads a fresh backup, which
     * makes the server delete every backup made with the old password.
     *
     * @return true if the new backup was uploaded, false if it is queued for retry
     */
    suspend fun onVaultPasswordChanged(newPassword: String): Boolean = withContext(Dispatchers.IO) {
        if (!prefs.cloudBackupEnabled) return@withContext true
        deriveKey(newPassword)
        try {
            upload()
            true
        } catch (_: Exception) {
            prefs.cloudBackupPending = true
            false
        }
    }

    /** Downloads the newest cloud backup, or null if the account has none. */
    suspend fun fetchLatest(): BackupPayload? = withContext(Dispatchers.IO) {
        api.latestBackup()?.let { restoreManager.parsePayload(it.payload) }
    }

    /**
     * Decrypts a downloaded backup with the vault password it was made under.
     *
     * @throws IllegalArgumentException if the password does not match
     */
    suspend fun decrypt(payload: BackupPayload, vaultPassword: String): List<OtpAccount> =
        withContext(Dispatchers.Default) {
            try {
                restoreManager.decryptPayload(payload, vaultPassword)
            } catch (e: java.security.GeneralSecurityException) {
                throw IllegalArgumentException("Incorrect vault password")
            }
        }

    /**
     * Adopts [vaultPassword] as the cloud key on this device without uploading. Used right after
     * a vault was restored from the cloud with that password.
     */
    suspend fun adopt(vaultPassword: String) = withContext(Dispatchers.Default) {
        deriveKey(vaultPassword)
        forgetSyncState()
        prefs.cloudBackupEnabled = true
    }

    private fun deriveKey(vaultPassword: String) {
        val salt = VaultCrypto.generateSalt()
        val key = VaultCrypto.deriveKeyFromPassword(vaultPassword, salt)
        prefs.cloudSalt = BackupManager.bytesToHex(salt)
        prefs.cloudKey = Base64.encodeToString(key.encoded, Base64.NO_WRAP)
    }

    private suspend fun upload() = uploadLock.withLock {
        val saltHex = prefs.cloudSalt ?: throw IllegalStateException("Cloud backup is off")
        val keyBytes = Base64.decode(prefs.cloudKey ?: throw IllegalStateException("Cloud backup is off"), Base64.NO_WRAP)
        val masterKey = vaultRepository.masterKey ?: throw IllegalStateException("Vault is locked")
        val prints = localAccounts(masterKey).map { fingerprint(it.second, keyBytes) }.toSet()
        val payload = encryptVault(saltHex, keyBytes)

        try {
            val made = api.uploadBackup(keyId(saltHex), gson.toJson(payload))
            prefs.cloudSeenBackupId = made.id
            prefs.cloudSyncBase = prints
        } catch (e: CloudException) {
            // Signed out remotely (password reset, account deleted): stop trying
            if (e.code == "unauthorized") disable()
            throw e
        }
        prefs.cloudLastBackupAt = System.currentTimeMillis()
        prefs.cloudBackupPending = false
    }

    /** The unlocked vault as a backup document encrypted with [keyBytes] (zeroized afterwards). */
    private suspend fun encryptVault(saltHex: String, keyBytes: ByteArray): BackupPayload {
        val masterKey = vaultRepository.masterKey ?: throw IllegalStateException("Vault is locked")
        val jsonBytes = backupManager.exportTokensJson(masterKey)
        val encrypted = try {
            VaultCrypto.encrypt(jsonBytes, VaultCrypto.keyFromBytes(keyBytes))
        } finally {
            VaultCrypto.zeroize(jsonBytes)
            VaultCrypto.zeroize(keyBytes)
        }
        return BackupPayload(
            version = 1,
            app = "VaultSpec",
            created = DateTimeFormatter.ISO_INSTANT.format(Instant.now()),
            params = BackupParams(n = 32768, r = 8, p = 1, salt = saltHex),
            data = Base64.encodeToString(encrypted.ciphertext, Base64.NO_WRAP),
            iv = Base64.encodeToString(encrypted.iv, Base64.NO_WRAP),
            sync = if (isSyncEnabled) true else null,
        )
    }

    // ── Scan & Connect ──

    /** Whether a pairing code can be made without asking for the vault password. */
    val hasBackupKey: Boolean get() = prefs.cloudKey != null && prefs.cloudSalt != null

    /**
     * Starts a pairing with a snapshot of the vault and returns its id and the token to draw. Uses the
     * cloud backup key when there is one, otherwise a key derived from [vaultPassword] that isn't kept.
     *
     * @throws IllegalArgumentException if [vaultPassword] is wrong
     */
    suspend fun startPairing(vaultPassword: String?): Pair<String, String> = withContext(Dispatchers.IO) {
        val saltHex: String
        val keyBytes: ByteArray
        if (hasBackupKey) {
            saltHex = prefs.cloudSalt!!
            keyBytes = Base64.decode(prefs.cloudKey!!, Base64.NO_WRAP)
        } else {
            requireNotNull(vaultPassword) { "Enter your vault password" }
            try {
                masterKeyManager.unlockWithPassword(context, vaultPassword)
            } catch (e: Exception) {
                throw IllegalArgumentException("Incorrect vault password")
            }
            val salt = VaultCrypto.generateSalt()
            saltHex = BackupManager.bytesToHex(salt)
            keyBytes = VaultCrypto.deriveKeyFromPassword(vaultPassword, salt).encoded
        }
        val pairing = api.startPairing(keyId(saltHex), gson.toJson(encryptVault(saltHex, keyBytes)))
        pairing.id to pairing.token
    }

    suspend fun pairingStatus(id: String): String = withContext(Dispatchers.IO) { api.pairingStatus(id) }

    suspend fun cancelPairing(id: String) = withContext(Dispatchers.IO) { api.cancelPairing(id) }

    /** The new device: claims a scanned token, which also signs in to the other device's account. */
    suspend fun claimPairing(token: String): BackupPayload = withContext(Dispatchers.IO) {
        restoreManager.parsePayload(api.claimPairing(token))
    }

    companion object {
        /** Two entries for the same login: issuer and name ignoring case, and the secret without spaces or padding. */
        fun identity(issuer: String, accountName: String, secret: String): String =
            "${issuer.lowercase()}|${accountName.lowercase()}|" +
                secret.uppercase().filterNot { it.isWhitespace() || it == '=' || it == '-' }

        /** An identity hashed with the cloud key, so the stored sync state reveals nothing about the account. */
        fun fingerprint(identity: String, keyBytes: ByteArray): String {
            val mac = Mac.getInstance("HmacSHA256")
            mac.init(SecretKeySpec(keyBytes, "HmacSHA256"))
            return BackupManager.bytesToHex(mac.doFinal(identity.toByteArray(Charsets.UTF_8)))
        }

        /**
         * A three-way merge by identity. Accounts on only one side are kept when they are new since the last sync
         * ([base], as fingerprints) and dropped when they were there before, which means the other side deleted
         * them, unless [deletes] is false. Returns the local identities to keep and the remote ones to add.
         */
        fun merge(
            local: List<String>,
            remote: List<String>,
            base: Set<String>,
            print: (String) -> String,
            deletes: Boolean = true,
        ): Pair<Set<String>, List<String>> {
            val localSet = local.toSet()
            val remoteSet = remote.toSet()
            // A backup from a device without Auto-sync only adds: it may not have the accounts added elsewhere yet
            val kept = if (deletes) local.filter { it in remoteSet || print(it) !in base }.toSet() else localSet
            val incoming = remote.filter { it !in localSet && print(it) !in base }.distinct()
            return kept to incoming
        }

        /**
         * Identifies which vault-password generation encrypted a backup, without revealing
         * anything about the key: the first 8 bytes of SHA-256(salt), hex-encoded.
         */
        fun keyId(saltHex: String): String {
            val digest = MessageDigest.getInstance("SHA-256").digest(BackupManager.hexToBytes(saltHex))
            return BackupManager.bytesToHex(digest.copyOf(8))
        }
    }
}
