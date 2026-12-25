package com.vaultspec.authenticator.ui.screen.account

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.compose.ui.graphics.Color
import android.content.Intent
import androidx.compose.ui.platform.LocalContext
import com.vaultspec.authenticator.ui.component.GroupCard
import com.vaultspec.authenticator.ui.component.PillChip
import com.vaultspec.authenticator.ui.component.VaultSwitch
import me.vaultspec.account.accountDomains
import com.vaultspec.authenticator.ui.component.AppIcons
import com.vaultspec.authenticator.ui.component.ErrorText
import com.vaultspec.authenticator.ui.component.HeroIcon
import com.vaultspec.authenticator.ui.component.LargeTitle
import com.vaultspec.authenticator.ui.component.NavBar
import com.vaultspec.authenticator.ui.component.PlainButton
import com.vaultspec.authenticator.ui.component.PrimaryButton
import com.vaultspec.authenticator.ui.component.TintedButton
import com.vaultspec.authenticator.ui.component.VaultScreen
import com.vaultspec.authenticator.ui.component.VaultTextField
import com.vaultspec.authenticator.ui.theme.VaultSpecDimens
import com.vaultspec.authenticator.ui.theme.mono

@Composable
fun AccountScreen(
    onNavigateBack: () -> Unit,
    onSignedIn: () -> Unit,
    viewModel: AccountViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(state.isSignedIn) {
        if (state.isSignedIn) onSignedIn()
    }

    LaunchedEffect(state.message) {
        state.message?.let {
            snackbarHostState.showSnackbar(it)
            viewModel.clearMessage()
        }
    }

    VaultScreen {
        Scaffold(
            topBar = { NavBar(onBack = onNavigateBack) },
            snackbarHost = { SnackbarHost(snackbarHostState) },
            containerColor = Color.Transparent,
        ) { padding ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .consumeWindowInsets(padding)
                    .imePadding()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = VaultSpecDimens.ScreenPadding)
            ) {
                when (state.mode) {
                    AccountMode.EnterCode -> EnterCodeContent(state, viewModel)
                    AccountMode.ResetPassword -> ResetPasswordContent(state, viewModel)
                    AccountMode.Recover -> RecoverContent(state, viewModel)
                    AccountMode.RecoveryKit -> RecoveryKitContent(state, viewModel)
                    else -> CredentialsContent(state, viewModel)
                }
                Spacer(modifier = Modifier.height(24.dp))
            }
        }
    }
}

@Composable
private fun CredentialsContent(state: AccountUiState, viewModel: AccountViewModel) {
    val signUp = state.mode == AccountMode.SignUp
    val usernames = signUp && state.v2

    LargeTitle(text = if (signUp) "Create Account" else "Sign In")

    Spacer(modifier = Modifier.height(8.dp))

    Text(
        text = if (usernames)
            "One VaultSpec account for Authenticator, Pass and what comes next. It keeps encrypted backups so you can restore on another device. Your keys are made on this device; your password never leaves it."
        else if (signUp)
            "A VaultSpec account keeps encrypted backups in the cloud so you can restore on another device."
        else
            "Sign in to your VaultSpec account to back up and restore.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )

    Spacer(modifier = Modifier.height(24.dp))

    VaultTextField(
        value = state.email,
        onValueChange = viewModel::onEmailChange,
        label = when {
            usernames -> "Username"
            signUp || !state.v2 -> "Email"
            else -> "Username or Email"
        },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
    )

    if (usernames) {
        Spacer(modifier = Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            accountDomains.forEach { domain ->
                PillChip(text = "@$domain", selected = state.domain == domain, onClick = { viewModel.onDomainChange(domain) })
            }
        }
        state.nameNote?.let { note ->
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = note,
                style = MaterialTheme.typography.bodySmall,
                color = if (state.nameAvailable == true) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(horizontal = 4.dp),
            )
        }
    }

    Spacer(modifier = Modifier.height(10.dp))

    VaultTextField(
        value = state.password,
        onValueChange = viewModel::onPasswordChange,
        label = "Account Password",
        placeholder = if (usernames) "Minimum 10 characters" else if (signUp) "Minimum 8 characters" else null,
        isPassword = true,
    )

    if (signUp) {
        Spacer(modifier = Modifier.height(10.dp))

        VaultTextField(
            value = state.confirmPassword,
            onValueChange = viewModel::onConfirmPasswordChange,
            label = "Confirm Account Password",
            isPassword = true,
        )

        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = "Use a different password from your vault password. Your vault password encrypts " +
                "your backups and is never sent to VaultSpec.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 4.dp),
        )
    }

    state.error?.let { error ->
        Spacer(modifier = Modifier.height(12.dp))
        ErrorText(error, modifier = Modifier.padding(horizontal = 4.dp))
    }

    Spacer(modifier = Modifier.height(24.dp))

    PrimaryButton(
        text = if (signUp) "Create Account" else "Sign In",
        onClick = viewModel::onSubmit,
        loading = state.isLoading,
    )

    Spacer(modifier = Modifier.height(8.dp))

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.fillMaxWidth(),
    ) {
        PlainButton(
            text = if (signUp) "I Already Have an Account" else "Create Account",
            onClick = { viewModel.onSwitchMode(if (signUp) AccountMode.SignIn else AccountMode.SignUp) },
        )
        if (!signUp) {
            PlainButton(
                text = "Forgot Password?",
                onClick = viewModel::onForgotPassword,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun EnterCodeContent(state: AccountUiState, viewModel: AccountViewModel) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 32.dp),
    ) {
        HeroIcon(icon = AppIcons.Mail)

        Spacer(modifier = Modifier.height(20.dp))

        Text(
            text = "Enter Verification Code",
            style = MaterialTheme.typography.headlineLarge,
            color = MaterialTheme.colorScheme.onBackground,
            textAlign = TextAlign.Center,
        )

        Spacer(modifier = Modifier.height(8.dp))

        Text(
            text = "We sent a 6-digit code to ${state.email.trim()}. It expires in 10 minutes.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
        )

        Spacer(modifier = Modifier.height(24.dp))

        VaultTextField(
            value = state.code,
            onValueChange = viewModel::onCodeChange,
            label = "Verification Code",
            monospace = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done),
        )

        state.error?.let { error ->
            Spacer(modifier = Modifier.height(12.dp))
            ErrorText(error)
        }

        Spacer(modifier = Modifier.height(24.dp))

        PrimaryButton(
            text = "Verify",
            onClick = viewModel::onSubmit,
            loading = state.isLoading,
        )

        Spacer(modifier = Modifier.height(10.dp))

        TintedButton(
            text = "Resend Code",
            onClick = viewModel::onResendCode,
            enabled = !state.isLoading,
        )

        Spacer(modifier = Modifier.height(8.dp))

        PlainButton(
            text = "Use a Different Email",
            onClick = { viewModel.onSwitchMode(AccountMode.SignIn) },
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/** Forgot the account password: the emailed code and a new password. Nothing changes without the code. */
@Composable
private fun ResetPasswordContent(state: AccountUiState, viewModel: AccountViewModel) {
    LargeTitle(text = "New Password")

    Spacer(modifier = Modifier.height(8.dp))

    Text(
        text = "If ${state.email.trim()} has a VaultSpec account, we sent it a 6-digit code. It expires in 10 minutes. " +
            "Changing the password signs out every device.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )

    Spacer(modifier = Modifier.height(24.dp))

    VaultTextField(
        value = state.code,
        onValueChange = viewModel::onCodeChange,
        label = "Code from the Email",
        monospace = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Next),
    )

    Spacer(modifier = Modifier.height(10.dp))

    VaultTextField(
        value = state.password,
        onValueChange = viewModel::onPasswordChange,
        label = "New Account Password",
        placeholder = "Minimum 8 characters",
        isPassword = true,
    )

    Spacer(modifier = Modifier.height(10.dp))

    VaultTextField(
        value = state.confirmPassword,
        onValueChange = viewModel::onConfirmPasswordChange,
        label = "Confirm New Password",
        isPassword = true,
    )

    Spacer(modifier = Modifier.height(12.dp))

    Text(
        text = "Your vault password stays the same: it isn't sent to VaultSpec, so it can't be reset.",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(horizontal = 4.dp),
    )

    state.error?.let { error ->
        Spacer(modifier = Modifier.height(12.dp))
        ErrorText(error, modifier = Modifier.padding(horizontal = 4.dp))
    }

    Spacer(modifier = Modifier.height(24.dp))

    PrimaryButton(text = "Change Password", onClick = viewModel::onSubmit, loading = state.isLoading)

    Spacer(modifier = Modifier.height(10.dp))

    TintedButton(text = "Resend Code", onClick = viewModel::onResendCode, enabled = !state.isLoading)

    Spacer(modifier = Modifier.height(8.dp))

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        PlainButton(
            text = "Back to Sign In",
            onClick = { viewModel.onSwitchMode(AccountMode.SignIn) },
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/** Forgot the password of a version 2 account: the recovery key, then a new password. */
@Composable
private fun RecoverContent(state: AccountUiState, viewModel: AccountViewModel) {
    LargeTitle(text = "Recover Your Account")

    Spacer(modifier = Modifier.height(8.dp))

    Text(
        text = "Use the recovery key you saved when you made your account. Choosing a new password signs out every device.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )

    Spacer(modifier = Modifier.height(24.dp))

    VaultTextField(
        value = state.email,
        onValueChange = viewModel::onEmailChange,
        label = "Username",
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
    )

    Spacer(modifier = Modifier.height(10.dp))

    VaultTextField(
        value = state.recoveryKeyInput,
        onValueChange = viewModel::onRecoveryKeyChange,
        label = "Recovery Key",
        monospace = true,
        placeholder = "XXXX-XXXX-XXXX-…",
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Ascii, imeAction = ImeAction.Next),
    )

    if (state.recoveryCodeSent) {
        Spacer(modifier = Modifier.height(10.dp))
        VaultTextField(
            value = state.code,
            onValueChange = viewModel::onCodeChange,
            label = "Code from Your Recovery Email",
            monospace = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Next),
        )
    }

    Spacer(modifier = Modifier.height(10.dp))

    VaultTextField(
        value = state.password,
        onValueChange = viewModel::onPasswordChange,
        label = "New Account Password",
        placeholder = "Minimum 10 characters",
        isPassword = true,
    )

    Spacer(modifier = Modifier.height(10.dp))

    VaultTextField(
        value = state.confirmPassword,
        onValueChange = viewModel::onConfirmPasswordChange,
        label = "Confirm New Password",
        isPassword = true,
    )

    Spacer(modifier = Modifier.height(12.dp))

    Text(
        text = "Your vault password stays the same: it isn't sent to VaultSpec, so it can't be reset.",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(horizontal = 4.dp),
    )

    state.error?.let { error ->
        Spacer(modifier = Modifier.height(12.dp))
        ErrorText(error, modifier = Modifier.padding(horizontal = 4.dp))
    }

    Spacer(modifier = Modifier.height(24.dp))

    PrimaryButton(text = "Recover Account", onClick = viewModel::onSubmit, loading = state.isLoading)

    Spacer(modifier = Modifier.height(8.dp))

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        PlainButton(
            text = "Back to Sign In",
            onClick = { viewModel.onSwitchMode(AccountMode.SignIn) },
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/** Shown once: the only way back into the account if the password is forgotten. */
@Composable
private fun RecoveryKitContent(state: AccountUiState, viewModel: AccountViewModel) {
    val key = state.recoveryKey.orEmpty()
    val context = LocalContext.current
    var saved by remember { mutableStateOf(false) }

    LargeTitle(text = "Save Your Recovery Key")

    Spacer(modifier = Modifier.height(8.dp))

    Text(
        text = "If you forget your account password, this key is the only way back into your VaultSpec account. " +
            "VaultSpec never sees it and can't recover your account for you.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )

    Spacer(modifier = Modifier.height(20.dp))

    GroupCard {
        Text(
            text = key,
            style = MaterialTheme.typography.titleMedium.mono(),
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.padding(16.dp),
        )
    }

    Spacer(modifier = Modifier.height(12.dp))

    TintedButton(text = "Save or Share", onClick = {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain")
            .putExtra(Intent.EXTRA_TEXT, "VaultSpec account recovery key for ${state.email.trim()}\n$key")
        context.startActivity(Intent.createChooser(send, "Save recovery key"))
    })

    Spacer(modifier = Modifier.height(16.dp))

    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        Text(
            text = "I've stored it somewhere safe, away from this device",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.weight(1f),
        )
        VaultSwitch(checked = saved, onCheckedChange = { saved = it })
    }

    Spacer(modifier = Modifier.height(24.dp))

    PrimaryButton(text = "Continue", onClick = viewModel::onSubmit, enabled = saved)
}
