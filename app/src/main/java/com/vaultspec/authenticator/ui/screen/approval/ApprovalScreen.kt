package com.vaultspec.authenticator.ui.screen.approval

import androidx.activity.compose.BackHandler
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.vaultspec.authenticator.approval.ApprovalManager
import com.vaultspec.authenticator.approval.ApprovalManager.Outcome
import com.vaultspec.authenticator.data.model.CloudSignInRequest
import com.vaultspec.authenticator.ui.component.AppIcons
import com.vaultspec.authenticator.ui.component.ErrorText
import com.vaultspec.authenticator.ui.component.HeroIcon
import com.vaultspec.authenticator.ui.component.PlainButton
import com.vaultspec.authenticator.ui.component.PrimaryButton
import com.vaultspec.authenticator.ui.component.VaultScreen
import com.vaultspec.authenticator.ui.theme.LocalVaultSpecColors
import com.vaultspec.authenticator.ui.theme.VaultSpecDimens
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.Instant

/**
 * Full-screen prompt for a sign-in waiting on this phone: "Sign in to <app>?" with three numbers.
 * Picking the number the other device shows (after Face/fingerprint unlock or the screen lock)
 * approves it; any other number, or Deny, turns it down. Shown over everything, locked vault included:
 * answering needs no vault access.
 */
@Composable
fun ApprovalOverlay(approvals: ApprovalManager, activity: FragmentActivity) {
    val pending by approvals.pending.collectAsState()
    // The request being shown; kept after answering so the outcome can be read
    var shown by remember { mutableStateOf<ApprovalManager.Pending?>(null) }
    var outcome by remember { mutableStateOf<Outcome?>(null) }
    LaunchedEffect(pending) {
        pending?.let { if (it.request.id != shown?.request?.id) { shown = it; outcome = null } }
    }
    val request = shown ?: return
    ApprovalScreen(
        pending = request,
        outcome = outcome,
        activity = activity,
        approvals = approvals,
        onOutcome = { outcome = it },
        onClose = {
            approvals.dismiss(request)
            shown = null
            outcome = null
        },
    )
}

@Composable
private fun ApprovalScreen(
    pending: ApprovalManager.Pending,
    outcome: Outcome?,
    activity: FragmentActivity,
    approvals: ApprovalManager,
    onOutcome: (Outcome) -> Unit,
    onClose: () -> Unit,
) {
    val request = pending.request
    val extra = LocalVaultSpecColors.current
    val scope = rememberCoroutineScope()
    var working by remember(request.id) { mutableStateOf(false) }
    var error by remember(request.id) { mutableStateOf<String?>(null) }
    val expiresAt = remember(request.id) { runCatching { Instant.parse(request.expiresAt).toEpochMilli() }.getOrDefault(0L) }
    var secondsLeft by remember(request.id) { mutableLongStateOf(secondsUntil(expiresAt)) }
    LaunchedEffect(request.id) {
        while (secondsLeft > 0) {
            delay(1000)
            secondsLeft = secondsUntil(expiresAt)
        }
    }
    val expired = secondsLeft <= 0 && outcome == null

    fun send(number: Int?) {
        working = true
        error = null
        scope.launch {
            try {
                onOutcome(approvals.answer(pending, number))
                com.vaultspec.authenticator.approval.SignInRequestService.cancelNotification(activity)
            } catch (e: Exception) {
                error = e.message ?: "Something went wrong. Try again."
            }
            working = false
        }
    }

    BackHandler { if (outcome != null || expired) onClose() else send(null) }

    // VaultScreen's backdrop is opaque; the theme's background colour is transparent, so the lock screen would show through
    VaultScreen {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = VaultSpecDimens.ScreenPadding, vertical = 32.dp),
        ) {
            when {
                outcome != null -> Result(outcome, onClose)
                expired -> {
                    HeroIcon(icon = AppIcons.Timer, color = extra.gray)
                    Spacer(Modifier.height(20.dp))
                    Title("Request expired")
                    Spacer(Modifier.height(8.dp))
                    Body("Start signing in again on the other device to get a new request.")
                    Spacer(Modifier.height(32.dp))
                    PrimaryButton(text = "Close", onClick = onClose)
                }
                else -> {
                    val (productIcon, productColor) = productLook(request.product)
                    HeroIcon(icon = productIcon, color = productColor)
                    Spacer(Modifier.height(20.dp))
                    Title("Sign in to ${request.app}?")
                    Spacer(Modifier.height(8.dp))
                    Body("${pending.label}\n\nTap the number shown on the screen you're signing in on. If you aren't signing in, tap Deny.")
                    Spacer(Modifier.height(32.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.fillMaxWidth()) {
                        request.choices.forEach { number ->
                            Button(
                                onClick = {
                                    error = null
                                    confirmWithDevice(activity, onSuccess = { send(number) }, onError = { error = it })
                                },
                                enabled = !working,
                                shape = VaultSpecDimens.ControlShape,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.14f),
                                    contentColor = MaterialTheme.colorScheme.primary,
                                ),
                                contentPadding = PaddingValues(0.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(96.dp)
                                    .semantics { contentDescription = "Number $number" },
                            ) {
                                Text("$number", fontSize = 40.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                    Spacer(Modifier.height(20.dp))
                    Text(
                        text = "Expires in ${secondsLeft / 60}:${(secondsLeft % 60).toString().padStart(2, '0')}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    error?.let {
                        Spacer(Modifier.height(12.dp))
                        ErrorText(it)
                    }
                    Spacer(Modifier.height(28.dp))
                    PrimaryButton(text = "Deny", onClick = { send(null) }, destructive = true, enabled = !working, loading = working)
                }
            }
        }
    }
}

@Composable
private fun Result(outcome: Outcome, onClose: () -> Unit) {
    val extra = LocalVaultSpecColors.current
    val (icon, color, title, body) = when (outcome) {
        Outcome.Approved -> Quad(AppIcons.CircleCheck, extra.green, "Sign-in approved", "You can go back to the other device.")
        Outcome.Denied -> Quad(AppIcons.CircleX, extra.red, "Sign-in denied", "Nobody was signed in. If it wasn't you, change your VaultSpec account password.")
        Outcome.WrongNumber -> Quad(AppIcons.CircleX, extra.red, "Wrong number", "That didn't match the number on the other device, so the sign-in was denied. Start again there to get a new request.")
        Outcome.Gone -> Quad(AppIcons.Timer, extra.gray, "Request no longer open", "It expired or was already answered.")
    }
    HeroIcon(icon = icon, color = color)
    Spacer(Modifier.height(20.dp))
    Title(title)
    Spacer(Modifier.height(8.dp))
    Body(body)
    Spacer(Modifier.height(32.dp))
    PrimaryButton(text = "Done", onClick = onClose)
}

private data class Quad<A, B, C, D>(val a: A, val b: B, val c: C, val d: D)

@Composable
private fun Title(text: String) = Text(
    text = text,
    style = MaterialTheme.typography.headlineLarge,
    color = MaterialTheme.colorScheme.onBackground,
    textAlign = TextAlign.Center,
)

@Composable
private fun Body(text: String) = Text(
    text = text,
    style = MaterialTheme.typography.bodyMedium,
    color = MaterialTheme.colorScheme.onSurfaceVariant,
    textAlign = TextAlign.Center,
)

private fun secondsUntil(epochMillis: Long): Long =
    ((epochMillis - System.currentTimeMillis()) / 1000).coerceAtLeast(0)

/** Face, fingerprint or the screen lock: strong biometrics where Android allows mixing them with the PIN. */
private val deviceAuthenticators: Int
    get() = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) BIOMETRIC_STRONG or DEVICE_CREDENTIAL
    else BIOMETRIC_WEAK or DEVICE_CREDENTIAL

/** Whether this phone has a screen lock, which approving sign-ins needs. */
fun canConfirmWithDevice(activity: FragmentActivity): Boolean =
    BiometricManager.from(activity).canAuthenticate(deviceAuthenticators) == BiometricManager.BIOMETRIC_SUCCESS

/** Asks for Face/fingerprint unlock or the screen lock before an approval is sent. */
fun confirmWithDevice(activity: FragmentActivity, onSuccess: () -> Unit, onError: (String) -> Unit) {
    if (!canConfirmWithDevice(activity)) {
        onError("Set a screen lock on this phone to approve sign-ins.")
        return
    }
    val prompt = BiometricPrompt(activity, ContextCompat.getMainExecutor(activity), object : BiometricPrompt.AuthenticationCallback() {
        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onSuccess()
        override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
            if (errorCode != BiometricPrompt.ERROR_USER_CANCELED && errorCode != BiometricPrompt.ERROR_NEGATIVE_BUTTON &&
                errorCode != BiometricPrompt.ERROR_CANCELED
            ) onError(errString.toString())
        }
    })
    prompt.authenticate(
        BiometricPrompt.PromptInfo.Builder()
            .setTitle("Approve sign-in")
            .setSubtitle("Confirm it's you")
            .setAllowedAuthenticators(deviceAuthenticators)
            .build()
    )
}

/** The icon and colour of the product being signed in to, so Mail, Drive and Pass requests look different at a glance. */
@Composable
private fun productLook(product: String?): Pair<ImageVector, Color> = when (product) {
    "mail" -> AppIcons.Mail to Color(0xFFD83A16)
    "drive" -> AppIcons.Folder to Color(0xFF0E8F86)
    "account" -> AppIcons.User to MaterialTheme.colorScheme.primary
    else -> AppIcons.Key to Color(0xFFD83A16)
}
