package com.vaultspec.authenticator.ui.screen.account

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vaultspec.authenticator.cloud.CloudApi
import com.vaultspec.authenticator.cloud.CloudException
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import me.vaultspec.account.NameStatus
import me.vaultspec.account.RecoveryStart
import me.vaultspec.account.accountDomains
import javax.inject.Inject

/**
 * [Recover]: a forgotten password on a version 2 account, with the recovery key. [RecoveryKit]: the account's
 * recovery key, shown once after sign-up or after an older account moves to version 2.
 */
enum class AccountMode { SignIn, SignUp, EnterCode, ResetPassword, Recover, RecoveryKit }

data class AccountUiState(
    val mode: AccountMode = AccountMode.SignIn,
    /** Email for older accounts; username or any address for version 2 accounts. */
    val email: String = "",
    val password: String = "",
    val confirmPassword: String = "",
    val code: String = "",
    val isLoading: Boolean = false,
    val error: String? = null,
    val message: String? = null,
    val isSignedIn: Boolean = false,
    /** Cloud has version 2 accounts on: sign-up takes a username, and the recovery key replaces emailed resets. */
    val v2: Boolean = false,
    val domain: String = accountDomains.first(),
    /** Whether the username can be taken, and what to say about it; null while unchecked. */
    val nameAvailable: Boolean? = null,
    val nameNote: String? = null,
    val recoveryKeyInput: String = "",
    /** Recovery sent a code to the account's confirmed recovery address. */
    val recoveryCodeSent: Boolean = false,
    /** The account's new recovery key, shown once. */
    val recoveryKey: String? = null,
)

@HiltViewModel
class AccountViewModel @Inject constructor(
    private val api: CloudApi,
) : ViewModel() {

    private val _state = MutableStateFlow(AccountUiState())
    val state: StateFlow<AccountUiState> = _state.asStateFlow()
    private var nameCheck: Job? = null

    init {
        viewModelScope.launch {
            val on = withContext(Dispatchers.IO) { runCatching { api.accountsV2() }.getOrDefault(false) }
            _state.update { it.copy(v2 = on) }
        }
    }

    fun onEmailChange(value: String) {
        _state.update { it.copy(email = value, error = null) }
        checkName()
    }
    fun onDomainChange(value: String) {
        _state.update { it.copy(domain = value) }
        checkName()
    }
    fun onPasswordChange(value: String) { _state.update { it.copy(password = value, error = null) } }
    fun onConfirmPasswordChange(value: String) { _state.update { it.copy(confirmPassword = value, error = null) } }
    fun onCodeChange(value: String) {
        _state.update { it.copy(code = value.filter(Char::isDigit).take(CODE_LENGTH), error = null) }
    }
    fun onRecoveryKeyChange(value: String) { _state.update { it.copy(recoveryKeyInput = value, error = null) } }
    fun clearMessage() { _state.update { it.copy(message = null) } }

    fun onSwitchMode(mode: AccountMode) {
        _state.update { it.copy(mode = mode, confirmPassword = "", code = "", error = null, recoveryCodeSent = false) }
        checkName()
    }

    /** Version 2 sign-up: whether the username can be taken, checked as it's typed. */
    private fun checkName() {
        nameCheck?.cancel()
        val s = _state.value
        _state.update { it.copy(nameAvailable = null, nameNote = null) }
        val name = s.email.trim()
        if (s.mode != AccountMode.SignUp || !s.v2 || name.isEmpty()) return
        nameCheck = viewModelScope.launch {
            delay(400)
            val status = withContext(Dispatchers.IO) { runCatching { api.checkName(name) }.getOrNull() } ?: return@launch
            val (ok, note) = when (status) {
                is NameStatus.Available -> true to "${status.name}@${_state.value.domain} is yours to take."
                NameStatus.Taken -> false to "That name is taken."
                is NameStatus.Unavailable -> false to (nameProblems[status.problem] ?: "That name isn't available.")
            }
            _state.update { it.copy(nameAvailable = ok, nameNote = note) }
        }
    }

    private fun isEmail(value: String) = android.util.Patterns.EMAIL_ADDRESS.matcher(value).matches()

    fun onSubmit() {
        val s = _state.value
        val email = s.email.trim()
        when (s.mode) {
            AccountMode.SignUp -> if (s.v2) createAccount(s, email) else oldSignUp(s, email)
            AccountMode.SignIn -> {
                if (!s.v2 && !isEmail(email)) return fail("Enter a valid email address")
                if (email.isEmpty()) return fail("Enter your username or email")
                if (s.password.isEmpty()) return fail("Enter your account password")
                run {
                    // Version 2 accounts sign in with OPAQUE; older (email) accounts with an emailed code
                    if (s.v2 && api.signInV2(email, s.password)) {
                        _state.update { it.copy(isSignedIn = true) }
                        return@run
                    }
                    if (!isEmail(email)) throw CloudException("invalid_credentials", "Wrong username or password.")
                    api.requestLoginCode(email, s.password)
                    _state.update { it.copy(mode = AccountMode.EnterCode, code = "") }
                }
            }
            AccountMode.ResetPassword -> {
                if (s.code.length != CODE_LENGTH) return fail("Enter the $CODE_LENGTH-digit code from the email")
                if (s.password.length < MIN_PASSWORD_LENGTH) return fail("Account password must be at least $MIN_PASSWORD_LENGTH characters")
                if (s.password != s.confirmPassword) return fail("Passwords do not match")
                run {
                    api.resetPassword(email, s.code, s.password)
                    _state.update {
                        it.copy(mode = AccountMode.SignIn, password = "", confirmPassword = "", code = "",
                                message = "Password changed. Sign in with your new password.")
                    }
                }
            }
            AccountMode.EnterCode -> {
                if (s.code.length != CODE_LENGTH) return fail("Enter the $CODE_LENGTH-digit code from the email")
                run {
                    api.verifyLoginCode(email, s.password, s.code)
                    // With version 2 on, the account moves to it now, with the password just checked
                    val key = runCatching { api.upgradeIfAvailable(s.password) }.getOrNull()
                    _state.update {
                        if (key != null) it.copy(mode = AccountMode.RecoveryKit, recoveryKey = key) else it.copy(isSignedIn = true)
                    }
                }
            }
            AccountMode.Recover -> recover(s, email)
            AccountMode.RecoveryKit -> _state.update { it.copy(isSignedIn = true, recoveryKey = null) }
        }
    }

    private fun createAccount(s: AccountUiState, name: String) {
        if (s.nameAvailable != true) return fail(s.nameNote ?: "Choose a username")
        if (s.password.length < MIN_V2_PASSWORD_LENGTH) return fail("Account password must be at least $MIN_V2_PASSWORD_LENGTH characters")
        if (s.password != s.confirmPassword) return fail("Passwords do not match")
        run {
            val key = api.createAccount(name, s.domain, s.password)
            _state.update { it.copy(mode = AccountMode.RecoveryKit, recoveryKey = key, password = "", confirmPassword = "") }
        }
    }

    private fun oldSignUp(s: AccountUiState, email: String) {
        if (!isEmail(email)) return fail("Enter a valid email address")
        if (s.password.length < MIN_PASSWORD_LENGTH) return fail("Account password must be at least $MIN_PASSWORD_LENGTH characters")
        if (s.password != s.confirmPassword) return fail("Passwords do not match")
        run {
            api.register(email, s.password)
            _state.update { it.copy(mode = AccountMode.EnterCode, code = "") }
        }
    }

    /** The recovery key (and, with a confirmed recovery address, the code it was sent), then a new password. */
    private fun recover(s: AccountUiState, name: String) {
        if (name.isEmpty()) return fail("Enter your username")
        if (s.recoveryKeyInput.isBlank()) return fail("Enter your recovery key")
        if (s.recoveryCodeSent && s.code.length != CODE_LENGTH) return fail("Enter the $CODE_LENGTH-digit code from the email")
        if (s.password.length < MIN_V2_PASSWORD_LENGTH) return fail("Account password must be at least $MIN_V2_PASSWORD_LENGTH characters")
        if (s.password != s.confirmPassword) return fail("Passwords do not match")
        run {
            when (val r = api.startRecovery(name, s.recoveryKeyInput, s.code.takeIf { s.recoveryCodeSent })) {
                RecoveryStart.CodeSent -> _state.update {
                    it.copy(recoveryCodeSent = true, code = "", message = "We sent a code to your recovery email.")
                }
                is RecoveryStart.Verified -> {
                    api.finishRecovery(r, s.password)
                    _state.update { it.copy(isSignedIn = true) }
                }
            }
        }
    }

    fun onResendCode() = run {
        val s = _state.value
        if (s.mode == AccountMode.ResetPassword) api.forgotPassword(s.email.trim())
        else api.requestLoginCode(s.email.trim(), s.password)
        _state.update { it.copy(code = "", message = "New code sent") }
    }

    /** Version 2: the recovery key. Older accounts (an outside email) get an emailed code. */
    fun onForgotPassword() {
        val s = _state.value
        val email = s.email.trim()
        if (s.v2 && !isOutsideEmail(email)) {
            _state.update { it.copy(mode = AccountMode.Recover, password = "", confirmPassword = "", code = "", recoveryCodeSent = false, error = null) }
            return
        }
        if (!isEmail(email)) return fail("Enter your email address first")
        run {
            api.forgotPassword(email)
            _state.update { it.copy(mode = AccountMode.ResetPassword, password = "", confirmPassword = "", code = "") }
        }
    }

    private fun isOutsideEmail(value: String): Boolean {
        val at = value.lastIndexOf('@')
        return at > 0 && value.substring(at + 1).lowercase() !in accountDomains
    }

    private fun fail(message: String) { _state.update { it.copy(error = message) } }

    /** Runs a blocking cloud call off the main thread with shared loading and error handling. */
    private fun run(block: () -> Unit) {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            try {
                withContext(Dispatchers.IO) { block() }
                _state.update { it.copy(isLoading = false) }
            } catch (e: CancellationException) {
                throw e
            } catch (e: CloudException) {
                _state.update { it.copy(isLoading = false, error = e.message) }
            } catch (e: Exception) {
                _state.update { it.copy(isLoading = false, error = "Something went wrong. Try again.") }
            }
        }
    }

    private companion object {
        const val MIN_PASSWORD_LENGTH = 8
        const val MIN_V2_PASSWORD_LENGTH = 10
        const val CODE_LENGTH = 6
        val nameProblems = mapOf(
            "too_short" to "Use at least 3 characters.",
            "too_long" to "Use 40 characters or fewer.",
            "bad_character" to "Use letters, numbers, dots, dashes and underscores.",
            "bad_start" to "Start with a letter or number.",
            "bad_end" to "End with a letter or number.",
            "double_separator" to "Don't put two dots, dashes or underscores together.",
            "reserved" to "That name isn't available.",
        )
    }
}
