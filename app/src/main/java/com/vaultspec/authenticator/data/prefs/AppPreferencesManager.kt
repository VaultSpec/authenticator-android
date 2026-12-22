package com.vaultspec.authenticator.data.prefs

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKeys
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AppPreferencesManager @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val prefs: SharedPreferences by lazy {
        EncryptedSharedPreferences.create(
            "app_preferences",
            MasterKeys.getOrCreate(MasterKeys.AES256_GCM_SPEC),
            context,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    }

    var allowScreenshots: Boolean
        get() = prefs.getBoolean(KEY_ALLOW_SCREENSHOTS, false)
        set(value) = prefs.edit().putBoolean(KEY_ALLOW_SCREENSHOTS, value).apply()

    var tapToReveal: Boolean
        get() = prefs.getBoolean(KEY_TAP_TO_REVEAL, false)
        set(value) = prefs.edit().putBoolean(KEY_TAP_TO_REVEAL, value).apply()

    var revealTimeoutSeconds: Int
        get() = prefs.getInt(KEY_REVEAL_TIMEOUT, 30)
        set(value) = prefs.edit().putInt(KEY_REVEAL_TIMEOUT, value).apply()

    var tapToCopy: Boolean
        get() = prefs.getBoolean(KEY_TAP_TO_COPY, false)
        set(value) = prefs.edit().putBoolean(KEY_TAP_TO_COPY, value).apply()

    var highlightOnTap: Boolean
        get() = prefs.getBoolean(KEY_HIGHLIGHT_ON_TAP, false)
        set(value) = prefs.edit().putBoolean(KEY_HIGHLIGHT_ON_TAP, value).apply()

    var passwordReminderDays: Int
        get() = prefs.getInt(KEY_PASSWORD_REMINDER_DAYS, 15)
        set(value) = prefs.edit().putInt(KEY_PASSWORD_REMINDER_DAYS, value).apply()

    var lastPasswordAuthTimestamp: Long
        get() = prefs.getLong(KEY_LAST_PASSWORD_AUTH, 0L)
        set(value) = prefs.edit().putLong(KEY_LAST_PASSWORD_AUTH, value).apply()

    // Theme mode: "system", "light", "dark"
    private val _themeModeFlow = MutableStateFlow("system")
    val themeModeFlow: StateFlow<String> = _themeModeFlow.asStateFlow()

    private val _pitchBlackFlow = MutableStateFlow(false)
    val pitchBlackFlow: StateFlow<Boolean> = _pitchBlackFlow.asStateFlow()

    var themeMode: String
        get() = prefs.getString(KEY_THEME_MODE, null)
            ?: if (prefs.contains(KEY_DARK_MODE)) {
                // Migrate legacy boolean to new tri-state
                if (prefs.getBoolean(KEY_DARK_MODE, false)) "dark" else "light"
            } else "system"
        set(value) {
            prefs.edit().putString(KEY_THEME_MODE, value).apply()
            _themeModeFlow.value = value
        }

    // Legacy accessor kept for launch-time window background (no Compose context)
    val darkMode: Boolean
        get() = themeMode == "dark"

    var pitchBlack: Boolean
        get() = prefs.getBoolean(KEY_PITCH_BLACK, false)
        set(value) {
            prefs.edit().putBoolean(KEY_PITCH_BLACK, value).apply()
            _pitchBlackFlow.value = value
        }

    fun initThemeFlows() {
        _themeModeFlow.value = themeMode
        _pitchBlackFlow.value = pitchBlack
    }

    var sessionTimeoutSeconds: Int
        get() = prefs.getInt(KEY_SESSION_TIMEOUT, 0)
        set(value) = prefs.edit().putInt(KEY_SESSION_TIMEOUT, value).apply()

    var lastBackgroundTimestamp: Long
        get() = prefs.getLong(KEY_LAST_BACKGROUND, 0L)
        set(value) = prefs.edit().putLong(KEY_LAST_BACKGROUND, value).apply()

    var backupFolderUri: String?
        get() = prefs.getString(KEY_BACKUP_FOLDER_URI, null)
        set(value) { prefs.edit().putString(KEY_BACKUP_FOLDER_URI, value).apply() }

    var autoBackupEnabled: Boolean
        get() = prefs.getBoolean(KEY_AUTO_BACKUP, false)
        set(value) = prefs.edit().putBoolean(KEY_AUTO_BACKUP, value).apply()

    /** Days between automatic local backups (see AutoBackupScheduler.PERIODS). */
    var localBackupPeriodDays: Int
        get() = prefs.getInt(KEY_LOCAL_BACKUP_PERIOD, 1)
        set(value) = prefs.edit().putInt(KEY_LOCAL_BACKUP_PERIOD, value).apply()

    var localLastBackupAt: Long
        get() = prefs.getLong(KEY_LOCAL_LAST_BACKUP, 0L)
        set(value) = prefs.edit().putLong(KEY_LOCAL_LAST_BACKUP, value).apply()

    var backupPassword: String?
        get() = prefs.getString(KEY_BACKUP_PASSWORD, null)
        set(value) {
            if (value != null) prefs.edit().putString(KEY_BACKUP_PASSWORD, value).apply()
            else prefs.edit().remove(KEY_BACKUP_PASSWORD).apply()
        }

    // ── VaultSpec Cloud ──

    var cloudEmail: String?
        get() = prefs.getString(KEY_CLOUD_EMAIL, null)
        set(value) = putOrRemove(KEY_CLOUD_EMAIL, value)

    /** The VaultSpec account is version 2: its password is proved with OPAQUE, never sent. */
    var cloudAccountV2: Boolean
        get() = prefs.getBoolean("cloud_account_v2", false)
        set(value) { prefs.edit().putBoolean("cloud_account_v2", value).apply() }

    var cloudAccessToken: String?
        get() = prefs.getString(KEY_CLOUD_ACCESS_TOKEN, null)
        set(value) = putOrRemove(KEY_CLOUD_ACCESS_TOKEN, value)

    var cloudRefreshToken: String?
        get() = prefs.getString(KEY_CLOUD_REFRESH_TOKEN, null)
        set(value) = putOrRemove(KEY_CLOUD_REFRESH_TOKEN, value)

    var cloudBackupEnabled: Boolean
        get() = prefs.getBoolean(KEY_CLOUD_BACKUP_ENABLED, false)
        set(value) = prefs.edit().putBoolean(KEY_CLOUD_BACKUP_ENABLED, value).apply()

    /** Base64 AES key derived from the vault password; encrypts cloud backups. */
    var cloudKey: String?
        get() = prefs.getString(KEY_CLOUD_KEY, null)
        set(value) = putOrRemove(KEY_CLOUD_KEY, value)

    /** Hex scrypt salt that [cloudKey] was derived with. */
    var cloudSalt: String?
        get() = prefs.getString(KEY_CLOUD_SALT, null)
        set(value) = putOrRemove(KEY_CLOUD_SALT, value)

    /** Days between automatic cloud backups (see AutoBackupScheduler.PERIODS). */
    var cloudBackupPeriodDays: Int
        get() = prefs.getInt(KEY_CLOUD_BACKUP_PERIOD, 1)
        set(value) = prefs.edit().putInt(KEY_CLOUD_BACKUP_PERIOD, value).apply()

    var cloudLastBackupAt: Long
        get() = prefs.getLong(KEY_CLOUD_LAST_BACKUP, 0L)
        set(value) = prefs.edit().putLong(KEY_CLOUD_LAST_BACKUP, value).apply()

    /** An upload failed and should be retried the next time the vault is open. */
    var cloudBackupPending: Boolean
        get() = prefs.getBoolean(KEY_CLOUD_BACKUP_PENDING, false)
        set(value) = prefs.edit().putBoolean(KEY_CLOUD_BACKUP_PENDING, value).apply()

    /** Merges accounts added or deleted on the user's other devices (needs cloud backup on). */
    var cloudSyncEnabled: Boolean
        get() = prefs.getBoolean(KEY_CLOUD_SYNC_ENABLED, false)
        set(value) = prefs.edit().putBoolean(KEY_CLOUD_SYNC_ENABLED, value).apply()

    /** The newest cloud backup this device has merged or made; another id means another device changed the vault. */
    var cloudSeenBackupId: String?
        get() = prefs.getString(KEY_CLOUD_SEEN_BACKUP, null)
        set(value) = putOrRemove(KEY_CLOUD_SEEN_BACKUP, value)

    /** Keyed hashes of the accounts after the last sync (never the accounts), to tell deletions from additions. */
    var cloudSyncBase: Set<String>
        get() = prefs.getStringSet(KEY_CLOUD_SYNC_BASE, null)?.toSet() ?: emptySet()
        set(value) = prefs.edit().putStringSet(KEY_CLOUD_SYNC_BASE, value).apply()

    /**
     * JSON map of token id → approver secret (and the push token Cloud has), for codes that approve
     * sign-ins to VaultSpec Pass. Kept only on this device: never backed up, exported or synced.
     */
    var approvers: String?
        get() = prefs.getString(KEY_APPROVERS, null)
        set(value) = putOrRemove(KEY_APPROVERS, value)

    private fun putOrRemove(key: String, value: String?) {
        if (value != null) prefs.edit().putString(key, value).apply()
        else prefs.edit().remove(key).apply()
    }

    var onboardingCompleted: Boolean
        get() = prefs.getBoolean(KEY_ONBOARDING_COMPLETED, false)
        set(value) = prefs.edit().putBoolean(KEY_ONBOARDING_COMPLETED, value).apply()

    companion object {
        private const val KEY_ALLOW_SCREENSHOTS = "allow_screenshots"
        private const val KEY_TAP_TO_REVEAL = "tap_to_reveal"
        private const val KEY_REVEAL_TIMEOUT = "reveal_timeout_seconds"
        private const val KEY_TAP_TO_COPY = "tap_to_copy"
        private const val KEY_HIGHLIGHT_ON_TAP = "highlight_on_tap"
        private const val KEY_PASSWORD_REMINDER_DAYS = "password_reminder_days"
        private const val KEY_LAST_PASSWORD_AUTH = "last_password_auth_timestamp"
        private const val KEY_DARK_MODE = "dark_mode" // legacy
        private const val KEY_THEME_MODE = "theme_mode"
        private const val KEY_PITCH_BLACK = "pitch_black"
        private const val KEY_SESSION_TIMEOUT = "session_timeout_seconds"
        private const val KEY_LAST_BACKGROUND = "last_background_timestamp"
        private const val KEY_BACKUP_FOLDER_URI = "backup_folder_uri"
        private const val KEY_AUTO_BACKUP = "auto_backup_enabled"
        private const val KEY_BACKUP_PASSWORD = "backup_password"
        private const val KEY_ONBOARDING_COMPLETED = "onboarding_completed"
        private const val KEY_LOCAL_BACKUP_PERIOD = "local_backup_period_days"
        private const val KEY_LOCAL_LAST_BACKUP = "local_last_backup_at"
        private const val KEY_CLOUD_BACKUP_PERIOD = "cloud_backup_period_days"
        private const val KEY_CLOUD_EMAIL = "cloud_email"
        private const val KEY_CLOUD_ACCESS_TOKEN = "cloud_access_token"
        private const val KEY_CLOUD_REFRESH_TOKEN = "cloud_refresh_token"
        private const val KEY_CLOUD_BACKUP_ENABLED = "cloud_backup_enabled"
        private const val KEY_CLOUD_KEY = "cloud_key"
        private const val KEY_CLOUD_SALT = "cloud_salt"
        private const val KEY_CLOUD_SEEN_BACKUP = "cloud_seen_backup_id"
        private const val KEY_CLOUD_SYNC_ENABLED = "cloud_sync_enabled"
        private const val KEY_CLOUD_SYNC_BASE = "cloud_sync_base"
        private const val KEY_CLOUD_LAST_BACKUP = "cloud_last_backup_at"
        private const val KEY_CLOUD_BACKUP_PENDING = "cloud_backup_pending"
        private const val KEY_APPROVERS = "approvers"
    }
}
