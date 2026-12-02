package com.vaultspec.authenticator.approval

import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import com.vaultspec.authenticator.cloud.CloudApi
import com.vaultspec.authenticator.cloud.CloudException
import com.vaultspec.authenticator.data.db.TokenDao
import com.vaultspec.authenticator.data.model.CloudSignInRequest
import com.vaultspec.authenticator.data.model.StoredApprover as Approver
import com.vaultspec.authenticator.data.prefs.AppPreferencesManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Approving sign-ins to VaultSpec Pass. Pass's setup QR for an authenticator app carries a one-time
 * `vsapprove` token; scanning it here while signed in to VaultSpec Cloud claims it, and Cloud returns
 * a secret that lets this phone answer that account's sign-in requests. The secret belongs to the
 * code it came with (by token id) and lives only in this phone's encrypted preferences: never in
 * backups, exports or Scan & Connect.
 *
 * The approval calls carry only the secret, no Cloud session. Cloud forgets an approver when
 * two-step sign-in is turned off or set up again; calls then fail with "not_an_approver" and the
 * secret is dropped.
 */
@Singleton
class ApprovalManager @Inject constructor(
    private val api: CloudApi,
    private val prefs: AppPreferencesManager,
    private val push: PushTokens,
    private val tokens: TokenDao,
) {
    /** A sign-in waiting for this phone, for the code with [accountId]. */
    data class Pending(val accountId: Long, val label: String, val request: CloudSignInRequest)

    enum class Outcome { Approved, Denied, WrongNumber, Gone }

    /** How claiming a setup code ended. */
    sealed interface ClaimResult {
        data object Claimed : ClaimResult
        /** Not signed in to VaultSpec Cloud: the code was added, approving wasn't set up. */
        data object NotSignedIn : ClaimResult
        /** Cloud said no ("wrong_account", "claim_expired", …); [message] is for the user. */
        data class Failed(val message: String) : ClaimResult
    }

    private val gson = Gson()
    private val lock = Mutex()

    private val _pending = MutableStateFlow<Pending?>(null)
    /** The sign-in waiting for an answer on this phone. */
    val pending: StateFlow<Pending?> = _pending.asStateFlow()

    /** Whether any code on this phone approves sign-ins. */
    val hasApprovers: Boolean get() = approvers().isNotEmpty()

    fun approves(accountId: Long): Boolean = accountId.toString() in approvers()

    /**
     * Makes this phone an approver for the account whose setup QR carried [token], tied to the code
     * just saved as [accountId]. Needs a Cloud session (an Authenticator one is enough).
     */
    suspend fun claim(accountId: Long, token: String): ClaimResult = withContext(Dispatchers.IO) {
        if (!api.isSignedIn) return@withContext ClaimResult.NotSignedIn
        val current = push.current()
        try {
            val approver = api.claimApprover(token, current.platform, current.token)
            lock.withLock {
                save(approvers() + (accountId.toString() to Approver(approver.secret, current.token)))
            }
            ClaimResult.Claimed
        } catch (e: CloudException) {
            when (e.code) {
                "unauthorized" -> ClaimResult.NotSignedIn
                "wrong_account" -> ClaimResult.Failed("This code is for a different VaultSpec account")
                "claim_expired" -> ClaimResult.Failed("Setup expired, start again in Pass")
                else -> ClaimResult.Failed(e.message ?: "Couldn't set up approving sign-ins")
            }
        }
    }

    /** The code was deleted from the app: Cloud stops sending its sign-ins here. */
    suspend fun remove(accountId: Long) = withContext(Dispatchers.IO) {
        val approver = approvers()[accountId.toString()] ?: return@withContext
        drop(accountId.toString())
        runCatching { api.removeApprover(approver.secret) }
    }

    /** Sends a new push token to Cloud for every approver (tokens change from time to time). */
    suspend fun onPushToken(token: String?) = withContext(Dispatchers.IO) {
        val platform = if (token != null) push.platform else "none"
        approvers().forEach { (id, approver) ->
            if (approver.pushToken == token) return@forEach
            try {
                api.updateApprover(approver.secret, platform, token)
                lock.withLock { approvers()[id]?.let { save(approvers() + (id to it.copy(pushToken = token))) } }
            } catch (e: CloudException) {
                if (e.code == "not_an_approver") drop(id)
            }
        }
    }

    /** Asks Cloud for a sign-in waiting on any approver. Quietly does nothing while offline. */
    suspend fun refresh() = withContext(Dispatchers.IO) {
        val all = approvers()
        if (all.isEmpty()) return@withContext
        var found: Pending? = null
        for ((id, approver) in all) {
            val entry = tokens.getById(id.toLong())
            if (entry == null) {
                // The code is gone (e.g. replaced by a restore): stop approving for it
                drop(id)
                runCatching { api.removeApprover(approver.secret) }
                continue
            }
            try {
                val request = api.pendingApproval(approver.secret) ?: continue
                if (found == null) found = Pending(id.toLong(), labelOf(entry.issuer, entry.accountName), request)
            } catch (e: CloudException) {
                if (e.code == "not_an_approver") drop(id)
            }
        }
        _pending.value = found
        // Keep Cloud's copy of the push token current, e.g. after notifications were allowed
        runCatching { onPushToken(push.current().token) }
    }

    /**
     * Answers [pending]: [number] approves if it's the one shown on the other device (a wrong one
     * denies), null denies.
     */
    suspend fun answer(pending: Pending, number: Int?): Outcome = withContext(Dispatchers.IO) {
        val id = pending.accountId.toString()
        val approver = approvers()[id] ?: return@withContext Outcome.Gone
        try {
            val decision = api.decideApproval(approver.secret, pending.request.id, number)
            when {
                decision.status == "approved" -> Outcome.Approved
                decision.reason == "wrong_number" -> Outcome.WrongNumber
                else -> Outcome.Denied
            }
        } catch (e: CloudException) {
            when (e.code) {
                "request_expired", "not_found" -> Outcome.Gone
                "not_an_approver" -> { drop(id); Outcome.Gone }
                else -> throw e
            }
        } finally {
            if (_pending.value?.request?.id == pending.request.id) _pending.value = null
        }
    }

    /** Hides [pending] without answering it. */
    fun dismiss(pending: Pending) {
        if (_pending.value?.request?.id == pending.request.id) _pending.value = null
    }

    private fun approvers(): Map<String, Approver> = prefs.approvers?.let {
        runCatching<Map<String, Approver>> { gson.fromJson(it, object : TypeToken<Map<String, Approver>>() {}.type) }.getOrNull()
    } ?: emptyMap()

    private fun save(map: Map<String, Approver>) {
        prefs.approvers = if (map.isEmpty()) null else gson.toJson(map)
    }

    private suspend fun drop(id: String) = lock.withLock {
        save(approvers() - id)
        if (_pending.value?.accountId?.toString() == id) _pending.value = null
    }

    private fun labelOf(issuer: String, accountName: String) =
        listOf(issuer, accountName).filter { it.isNotBlank() }.joinToString(" · ")
}
