package com.vaultspec.authenticator.approval

import com.vaultspec.authenticator.cloud.CloudApi
import com.vaultspec.authenticator.cloud.CloudException
import com.vaultspec.authenticator.data.model.CloudSignInRequest
import com.vaultspec.authenticator.data.prefs.AppPreferencesManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Approving sign-ins to VaultSpec Pass from this phone. When it's on, Pass can ask this phone to
 * confirm a sign-in instead of asking for a code: the phone shows three numbers and the person
 * picks the one Pass shows.
 *
 * The approver secret lives in encrypted preferences. Cloud forgets the approver when the account
 * password changes; any call then fails with "not_an_approver" and the switch turns itself off.
 */
@Singleton
class ApprovalManager @Inject constructor(
    private val api: CloudApi,
    private val prefs: AppPreferencesManager,
    private val push: PushTokens,
) {
    private val _enabled = MutableStateFlow(prefs.approverSecret != null)
    val enabled: StateFlow<Boolean> = _enabled.asStateFlow()

    private val _pending = MutableStateFlow<CloudSignInRequest?>(null)
    /** The sign-in waiting for an answer on this phone. */
    val pending: StateFlow<CloudSignInRequest?> = _pending.asStateFlow()

    /** Turns approving on. Throws [CloudException] "code_required" when the account needs a second factor. */
    suspend fun enable(code: String? = null) = withContext(Dispatchers.IO) {
        val token = push.current()
        val approver = api.enrollApprover(token.platform, token.token, code)
        prefs.approverSecret = approver.secret
        prefs.approverPushToken = token.token
        _enabled.value = true
    }

    /** Turns approving off; locally even if Cloud can't be reached. */
    suspend fun disable() = withContext(Dispatchers.IO) {
        val secret = prefs.approverSecret
        clearLocal()
        if (secret != null && api.isSignedIn) runCatching { api.removeApprover(secret) }
    }

    /** Sends a new push token to Cloud (they change from time to time). */
    suspend fun onPushToken(token: String?) = withContext(Dispatchers.IO) {
        val secret = prefs.approverSecret ?: return@withContext
        if (token == prefs.approverPushToken) return@withContext
        guarded {
            api.updateApprover(secret, if (token != null) push.platform else "none", token)
            prefs.approverPushToken = token
        }
    }

    /** Asks Cloud for a waiting sign-in. Quietly does nothing while off or offline. */
    suspend fun refresh() = withContext(Dispatchers.IO) {
        val secret = prefs.approverSecret ?: return@withContext
        runCatching { guarded { _pending.value = api.pendingApproval(secret) } }
        // Keep Cloud's copy of the push token current, e.g. after notifications were allowed
        runCatching { onPushToken(push.current().token) }
    }

    /**
     * Answers [request]: [number] approves if it's the one shown on the other device (a wrong one
     * denies), null denies. Returns the outcome to show.
     */
    suspend fun answer(request: CloudSignInRequest, number: Int?): Outcome = withContext(Dispatchers.IO) {
        val secret = prefs.approverSecret ?: return@withContext Outcome.Gone
        try {
            val decision = guarded { api.decideApproval(secret, request.id, number) }
            when {
                decision.status == "approved" -> Outcome.Approved
                decision.reason == "wrong_number" -> Outcome.WrongNumber
                else -> Outcome.Denied
            }
        } catch (e: CloudException) {
            if (e.code == "request_expired" || e.code == "not_found") Outcome.Gone else throw e
        } finally {
            if (_pending.value?.id == request.id) _pending.value = null
        }
    }

    /** Hides [request] without answering it, e.g. once it has expired. */
    fun dismiss(request: CloudSignInRequest) {
        if (_pending.value?.id == request.id) _pending.value = null
    }

    /** Clears approving on this phone, e.g. on signing out (Cloud forgets it with the session). */
    fun clearLocal() {
        prefs.approverSecret = null
        prefs.approverPushToken = null
        _enabled.value = false
        _pending.value = null
    }

    /** Runs a call, turning approving off if Cloud no longer knows this phone or the session ended. */
    private inline fun <T> guarded(block: () -> T): T = try {
        block()
    } catch (e: CloudException) {
        if (e.code == "not_an_approver" || (e.code == "unauthorized" && !api.isSignedIn)) clearLocal()
        throw e
    }

    enum class Outcome { Approved, Denied, WrongNumber, Gone }
}
