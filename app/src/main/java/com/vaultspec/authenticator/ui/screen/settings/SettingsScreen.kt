package com.vaultspec.authenticator.ui.screen.settings

import android.content.Intent
import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.text.format.DateUtils
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.hilt.navigation.compose.hiltViewModel
import com.vaultspec.authenticator.backup.AutoBackupScheduler
import com.vaultspec.authenticator.ui.component.AppIcons
import com.vaultspec.authenticator.ui.component.CircleIconButton
import com.vaultspec.authenticator.ui.component.ErrorText
import com.vaultspec.authenticator.ui.component.GroupCard
import com.vaultspec.authenticator.ui.component.GroupDivider
import com.vaultspec.authenticator.ui.component.LargeTitle
import com.vaultspec.authenticator.ui.component.NavBar
import com.vaultspec.authenticator.ui.component.SectionHeader
import com.vaultspec.authenticator.ui.component.SegmentedControl
import com.vaultspec.authenticator.ui.component.TintedButton
import com.vaultspec.authenticator.ui.component.VaultDialog
import com.vaultspec.authenticator.ui.component.VaultScreen
import com.vaultspec.authenticator.ui.component.VaultSwitch
import com.vaultspec.authenticator.ui.component.VaultTextField
import com.vaultspec.authenticator.ui.theme.LocalVaultSpecColors
import com.vaultspec.authenticator.ui.theme.VaultSpecDimens

@Composable
fun SettingsScreen(
    onNavigateBack: () -> Unit,
    onOpenAccount: () -> Unit,
    onConnectDevice: () -> Unit,
    onLockNow: () -> Unit = {},
    viewModel: SettingsViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsState()
    val context = LocalContext.current
    val extra = LocalVaultSpecColors.current
    val accent = MaterialTheme.colorScheme.primary
    val snackbarHostState = remember { SnackbarHostState() }

    val backupFolderPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocumentTree()
    ) { uri ->
        uri?.let {
            context.contentResolver.takePersistableUriPermission(
                it,
                Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            )
            viewModel.onBackupFolderSelected(it)
        }
    }

    val filePickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        uri?.let {
            context.contentResolver.takePersistableUriPermission(
                it, Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
            viewModel.onRestoreFileSelected(it)
        }
    }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { }
    val askForNotifications = {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { viewModel.refreshCloudState() }

    LaunchedEffect(state.message) {
        state.message?.let {
            snackbarHostState.showSnackbar(it)
            viewModel.clearMessage()
        }
    }

    VaultScreen {
        Scaffold(
            topBar = {
                NavBar(
                    onBack = onNavigateBack,
                    actions = {
                        CircleIconButton(
                            icon = AppIcons.Check,
                            contentDescription = "Done",
                            onClick = onNavigateBack,
                            tint = Color.White,
                            containerColor = accent,
                            bordered = false,
                        )
                    },
                )
            },
            snackbarHost = { SnackbarHost(snackbarHostState) },
            containerColor = Color.Transparent,
        ) { padding ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = VaultSpecDimens.ScreenPadding)
                    .padding(bottom = 32.dp),
            ) {
                LargeTitle(text = "Settings")
                Spacer(modifier = Modifier.height(24.dp))

                // ── Security (iOS order) ──
                SectionHeader("Security")
                GroupCard {
                    SettingsToggleItem(
                        icon = AppIcons.Fingerprint,
                        title = "Biometric Unlock",
                        subtitle = "Use fingerprint or face to unlock",
                        checked = state.biometricEnabled,
                        onCheckedChange = viewModel::onBiometricToggle,
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.Timer,
                        title = "Auto-Lock",
                        subtitle = "Lock after leaving the app",
                        value = formatTimeout(state.sessionTimeoutSeconds),
                        cycles = true,
                        onClick = {
                            val next = when (state.sessionTimeoutSeconds) {
                                0 -> 120
                                120 -> 300
                                300 -> 600
                                600 -> 900
                                else -> 0
                            }
                            viewModel.onSessionTimeoutChange(next)
                        },
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.Key,
                        title = "Change Vault Password",
                        subtitle = "Update your vault password",
                        accentTitle = true,
                        onClick = viewModel::onShowChangePassword,
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.Lock,
                        title = "Lock Now",
                        subtitle = "Lock the vault immediately",
                        accentTitle = true,
                        onClick = {
                            viewModel.lockNow()
                            onLockNow()
                        },
                    )
                }
                Spacer(modifier = Modifier.height(28.dp))

                // ── Behavior ──
                SectionHeader("Behavior")
                GroupCard {
                    SettingsToggleItem(
                        icon = AppIcons.Camera,
                        title = "Allow Screenshots",
                        subtitle = "When off, codes are blank in screenshots, screen recordings and mirrored screens.",
                        checked = state.allowScreenshots,
                        onCheckedChange = viewModel::onAllowScreenshotsToggle,
                    )
                    GroupDivider()
                    SettingsToggleItem(
                        icon = AppIcons.Eye,
                        title = "Tap to Reveal Codes",
                        subtitle = "Codes are hidden until tapped (${state.revealTimeoutSeconds}s timeout).",
                        checked = state.tapToReveal,
                        onCheckedChange = viewModel::onTapToRevealToggle,
                    )
                    GroupDivider()
                    SettingsToggleItem(
                        icon = AppIcons.Copy,
                        title = "Tap to Copy Code",
                        subtitle = "Tap an account to copy its code to the clipboard.",
                        checked = state.tapToCopy,
                        onCheckedChange = viewModel::onTapToCopyToggle,
                    )
                    GroupDivider()
                    SettingsToggleItem(
                        icon = AppIcons.Highlighter,
                        title = "Highlight Account on Tap",
                        subtitle = "1st tap highlights, 2nd tap copies.",
                        checked = state.highlightOnTap,
                        onCheckedChange = viewModel::onHighlightOnTapToggle,
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.CalendarClock,
                        title = "Password Reminder",
                        subtitle = "Ask for the vault password periodically.",
                        value = "${state.passwordReminderDays} days",
                        cycles = true,
                        onClick = {
                            val next = when (state.passwordReminderDays) {
                                7 -> 15
                                15 -> 30
                                else -> 7
                            }
                            viewModel.onPasswordReminderDaysChange(next)
                        },
                    )
                }
                Spacer(modifier = Modifier.height(28.dp))

                // ── Local Backup (Android-only) ──
                SectionHeader("Local Backup")
                GroupCard {
                    SettingsItem(
                        icon = AppIcons.Folder,
                        title = "Backup Folder",
                        subtitle = if (state.backupFolderUri != null) "Folder selected" else "Tap to select backup folder",
                        action = if (state.backupFolderUri != null) "Change" else "Set",
                        onClick = { backupFolderPickerLauncher.launch(null) },
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.LockKeyhole,
                        title = "Backup Password",
                        subtitle = if (state.hasBackupPassword) "Password set" else "Tap to set backup password",
                        action = if (state.hasBackupPassword) "Change" else "Set",
                        onClick = viewModel::onShowBackupPasswordDialog,
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.CloudUpload,
                        title = "Back Up Now",
                        subtitle = if (state.localLastBackupAt == 0L) "Save encrypted backup to selected folder"
                            else lastBackupLabel(state.localLastBackupAt),
                        onClick = { viewModel.onManualBackup(context) },
                    )
                    GroupDivider()
                    SettingsToggleItem(
                        icon = AppIcons.RefreshCw,
                        title = "Auto-backup",
                        subtitle = "Back up to the folder on a schedule",
                        checked = state.autoBackupEnabled,
                        onCheckedChange = { enabled ->
                            if (enabled) askForNotifications()
                            viewModel.onAutoBackupToggle(enabled)
                        },
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.CalendarClock,
                        title = "Frequency",
                        subtitle = "Runs when you open VaultSpec",
                        value = AutoBackupScheduler.periodLabel(state.localBackupPeriodDays),
                        cycles = true,
                        enabled = state.autoBackupEnabled,
                        onClick = viewModel::onLocalBackupPeriodCycle,
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.History,
                        title = "Restore from Backup",
                        subtitle = "Import accounts from a backup file",
                        onClick = viewModel::onShowRestoreDialog,
                    )
                }
                Spacer(modifier = Modifier.height(28.dp))

                // ── Cloud Backup ──
                SectionHeader("Cloud Backup")
                GroupCard {
                    val email = state.cloudEmail
                    if (email == null) {
                        SettingsItem(
                            icon = AppIcons.Cloud,
                            title = "VaultSpec Account",
                            subtitle = "Sign in to keep encrypted backups in the cloud",
                            action = "Sign In",
                            onClick = onOpenAccount,
                        )
                    } else {
                        SettingsItem(
                            icon = AppIcons.User,
                            title = email,
                            subtitle = "VaultSpec account",
                            onClick = null,
                        )
                        GroupDivider()
                        SettingsToggleItem(
                            icon = AppIcons.Cloud,
                            title = "Auto-backup",
                            subtitle = "Encrypted on this device with your vault password",
                            checked = state.cloudBackupEnabled,
                            onCheckedChange = { enabled ->
                                if (enabled) askForNotifications()
                                viewModel.onCloudBackupToggle(enabled)
                            },
                            enabled = !state.cloudBusy,
                        )
                        GroupDivider()
                        SettingsToggleItem(
                            icon = AppIcons.RefreshCw,
                            title = "Auto-sync",
                            subtitle = state.cloudSyncError
                                ?: "Accounts added or deleted here appear on your other devices with Auto-sync on",
                            checked = state.cloudSyncEnabled,
                            onCheckedChange = viewModel::onCloudSyncToggle,
                            enabled = !state.cloudBusy,
                        )
                        GroupDivider()
                        SettingsItem(
                            icon = AppIcons.CalendarClock,
                            title = "Frequency",
                            subtitle = "Runs when you open VaultSpec",
                            value = AutoBackupScheduler.periodLabel(state.cloudBackupPeriodDays),
                            cycles = true,
                            enabled = state.cloudBackupEnabled,
                            onClick = viewModel::onCloudBackupPeriodCycle,
                        )
                        GroupDivider()
                        SettingsItem(
                            icon = AppIcons.CloudUpload,
                            title = "Back Up Now",
                            subtitle = when {
                                !state.cloudBackupEnabled -> "Turn on Auto-backup first"
                                state.cloudBusy -> "Working…"
                                state.cloudLastBackupAt == 0L -> "No backup yet"
                                else -> lastBackupLabel(state.cloudLastBackupAt)
                            },
                            enabled = state.cloudBackupEnabled && !state.cloudBusy,
                            onClick = viewModel::onCloudBackupNow,
                        )
                        GroupDivider()
                        SettingsItem(
                            icon = AppIcons.Smartphone,
                            title = "Connect a Device",
                            subtitle = "Show a code to set up a new phone or iPhone",
                            onClick = onConnectDevice,
                        )
                        GroupDivider()
                        SettingsItem(
                            icon = AppIcons.CloudDownload,
                            title = "Restore from Cloud",
                            subtitle = "Replace accounts with your latest cloud backup",
                            onClick = { viewModel.onShowCloudDialog(CloudDialog.Restore) },
                        )
                        GroupDivider()
                        SettingsItem(
                            icon = AppIcons.LogOut,
                            title = "Sign Out",
                            subtitle = "Cloud backups stay in your account",
                            onClick = viewModel::onCloudSignOut,
                        )
                        GroupDivider()
                        SettingsItem(
                            icon = AppIcons.UserX,
                            title = "Delete Account",
                            subtitle = "Remove your account and all cloud backups",
                            titleColor = extra.red,
                            onClick = { viewModel.onShowCloudDialog(CloudDialog.DeleteAccount) },
                        )
                    }
                }
                SectionFooter(
                    "Backups are encrypted on this device. The server only stores ciphertext.",
                )
                Spacer(modifier = Modifier.height(20.dp))

                // ── Vault ──
                SectionHeader("Vault")
                GroupCard {
                    SettingsLabeledRow(label = "Accounts", value = state.accountCount.toString())
                    GroupDivider(startIndent = 16.dp)
                    SettingsLabeledRow(label = "Encryption", value = "AES-256-GCM")
                }
                SectionFooter(
                    "Codes are generated on this device. The vault locks whenever VaultSpec leaves the screen.",
                )
                Spacer(modifier = Modifier.height(20.dp))

                // ── Appearance (Android-only) ──
                SectionHeader("Appearance")
                GroupCard {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(start = 16.dp, end = 16.dp, top = 12.dp),
                    ) {
                        SoftAccentIcon(AppIcons.Moon)
                        Spacer(modifier = Modifier.width(12.dp))
                        Text("Theme", style = MaterialTheme.typography.bodyLarge)
                    }
                    SegmentedControl(
                        options = listOf("system" to "System", "light" to "Light", "dark" to "Dark"),
                        selected = state.themeMode,
                        onSelect = viewModel::onThemeModeChange,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
                    )
                    GroupDivider()
                    SettingsToggleItem(
                        icon = AppIcons.Contrast,
                        title = "Pitch Black",
                        subtitle = "AMOLED-friendly pure black theme",
                        checked = state.pitchBlack,
                        onCheckedChange = viewModel::onPitchBlackToggle,
                        enabled = state.themeMode == "dark",
                    )
                }
                Spacer(modifier = Modifier.height(28.dp))

                // ── About ──
                SectionHeader("About")
                GroupCard {
                    SettingsItem(
                        icon = AppIcons.Info,
                        title = "Version",
                        subtitle = "VaultSpec Authenticator",
                        value = context.packageManager.getPackageInfo(context.packageName, 0).versionName,
                        onClick = null,
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.ShieldCheck,
                        title = "Privacy Policy",
                        subtitle = "View our privacy policy",
                        accentTitle = true,
                        onClick = {
                            context.startActivity(
                                Intent(Intent.ACTION_VIEW, Uri.parse("https://www.vaultspec.in/privacy")),
                            )
                        },
                    )
                    GroupDivider()
                    SettingsItem(
                        icon = AppIcons.Info,
                        title = "vaultspec.in",
                        subtitle = "Product website",
                        accentTitle = true,
                        onClick = {
                            context.startActivity(
                                Intent(Intent.ACTION_VIEW, Uri.parse("https://www.vaultspec.in")),
                            )
                        },
                    )
                }
            }
        }
    }

    // ── Dialogs (unchanged behavior) ──
    if (state.showChangePassword) {
        VaultDialog(
            title = "Change Password",
            confirmText = "Change",
            onConfirm = viewModel::onChangePassword,
            onDismiss = viewModel::onDismissChangePassword,
        ) {
            VaultTextField(
                value = state.newPassword,
                onValueChange = viewModel::onNewPasswordChange,
                label = "New Password",
                isPassword = true,
                onSurface = true,
            )
            VaultTextField(
                value = state.confirmNewPassword,
                onValueChange = viewModel::onConfirmNewPasswordChange,
                label = "Confirm New Password",
                isPassword = true,
                onSurface = true,
            )
            state.error?.let { ErrorText(it) }
        }
    }

    if (state.showBackupPasswordDialog) {
        VaultDialog(
            title = if (state.hasBackupPassword) "Change Backup Password" else "Set Backup Password",
            message = if (state.hasBackupPassword)
                "New backups will be encrypted with this password. Older backups still need the previous one."
            else
                "This password will be used to encrypt your backups. You'll need it to restore.",
            confirmText = "Save",
            onConfirm = viewModel::onSaveBackupPassword,
            onDismiss = viewModel::onDismissBackupPasswordDialog,
        ) {
            VaultTextField(
                value = state.backupPassword,
                onValueChange = viewModel::onBackupPasswordChange,
                label = if (state.hasBackupPassword) "New Backup Password" else "Backup Password",
                isPassword = true,
                onSurface = true,
            )
            state.error?.let { ErrorText(it) }
        }
    }

    if (state.showRestoreDialog) {
        VaultDialog(
            title = "Restore from Backup",
            message = "This will replace all current accounts with the backup data.",
            confirmText = "Restore",
            destructive = true,
            loading = state.isLoading,
            onConfirm = { viewModel.onRestore(context) },
            onDismiss = viewModel::onDismissRestoreDialog,
        ) {
            TintedButton(
                text = if (state.restoreFileUri != null) "File Selected" else "Select Backup File",
                icon = if (state.restoreFileUri != null) AppIcons.CircleCheck else AppIcons.FileUp,
                onClick = { filePickerLauncher.launch(arrayOf("*/*")) },
            )
            VaultTextField(
                value = state.restorePassword,
                onValueChange = viewModel::onRestorePasswordChange,
                label = "Backup Password",
                isPassword = true,
                onSurface = true,
            )
            state.error?.let { ErrorText(it) }
        }
    }

    when (state.cloudDialog) {
        CloudDialog.Enable -> VaultDialog(
            title = "Turn On Cloud Backup",
            message = "Enter your vault password. Backups are encrypted with it on this device, " +
                "and you'll need it to restore them.",
            confirmText = "Turn On",
            loading = state.cloudBusy,
            onConfirm = { viewModel.onCloudEnable() },
            onDismiss = viewModel::onDismissCloudDialog,
        ) {
            VaultTextField(
                value = state.cloudPassword,
                onValueChange = viewModel::onCloudPasswordChange,
                label = "Vault Password",
                isPassword = true,
                onSurface = true,
            )
            state.error?.let { ErrorText(it) }
        }

        CloudDialog.EnableSync -> VaultDialog(
            title = "Turn On Auto-sync",
            message = "Enter your vault password. Accounts you add or delete here will appear on your " +
                "other devices with Auto-sync on, and theirs here. Use the same vault password on each device.",
            confirmText = "Turn On",
            loading = state.cloudBusy,
            onConfirm = viewModel::onCloudEnableSync,
            onDismiss = viewModel::onDismissCloudDialog,
        ) {
            VaultTextField(
                value = state.cloudPassword,
                onValueChange = viewModel::onCloudPasswordChange,
                label = "Vault Password",
                isPassword = true,
                onSurface = true,
            )
            state.error?.let { ErrorText(it) }
        }

        CloudDialog.ConfirmReplace -> VaultDialog(
            title = "Replace Cloud Backup?",
            message = "This account already has a backup from another vault. Backing up from this " +
                "device deletes it. To keep those accounts, cancel and use Restore from Cloud first.",
            icon = AppIcons.CloudUpload,
            destructive = true,
            confirmText = "Replace",
            loading = state.cloudBusy,
            onConfirm = { viewModel.onCloudEnable(replaceExisting = true) },
            onDismiss = viewModel::onDismissCloudDialog,
        ) {
            state.error?.let { ErrorText(it) }
        }

        CloudDialog.Restore -> VaultDialog(
            title = "Restore from Cloud",
            message = "This replaces all accounts on this device with your latest cloud backup. " +
                "Enter the vault password the backup was made with.",
            destructive = true,
            confirmText = "Restore",
            loading = state.cloudBusy,
            onConfirm = viewModel::onCloudRestore,
            onDismiss = viewModel::onDismissCloudDialog,
        ) {
            VaultTextField(
                value = state.cloudPassword,
                onValueChange = viewModel::onCloudPasswordChange,
                label = "Vault Password",
                isPassword = true,
                onSurface = true,
            )
            state.error?.let { ErrorText(it) }
        }

        CloudDialog.DeleteAccount -> VaultDialog(
            title = "Delete Account?",
            message = "Your VaultSpec account and every cloud backup will be permanently deleted. " +
                "Accounts on this device are not affected.",
            icon = AppIcons.UserX,
            destructive = true,
            confirmText = "Delete",
            loading = state.cloudBusy,
            onConfirm = viewModel::onCloudDeleteAccount,
            onDismiss = viewModel::onDismissCloudDialog,
        ) {
            VaultTextField(
                value = state.cloudPassword,
                onValueChange = viewModel::onCloudPasswordChange,
                label = "Account Password",
                isPassword = true,
                onSurface = true,
            )
            state.error?.let { ErrorText(it) }
        }

        null -> Unit
    }

    LaunchedEffect(state.showBiometricPrompt, state.biometricEnrollCipher) {
        if (state.showBiometricPrompt && state.biometricEnrollCipher != null) {
            viewModel.onBiometricPromptShown()
            val activity = context as? FragmentActivity ?: return@LaunchedEffect
            val cipher = state.biometricEnrollCipher ?: return@LaunchedEffect
            val executor = ContextCompat.getMainExecutor(context)
            val prompt = BiometricPrompt(activity, executor, object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    result.cryptoObject?.cipher?.let { viewModel.onBiometricEnrollSuccess(it) }
                        ?: viewModel.onBiometricEnrollError("Authentication succeeded but no cipher returned")
                }
                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    viewModel.onBiometricEnrollError(errString.toString())
                }
                override fun onAuthenticationFailed() { }
            })
            val promptInfo = BiometricPrompt.PromptInfo.Builder()
                .setTitle("Enable Biometric Unlock")
                .setSubtitle("Authenticate to enable biometric unlock")
                .setNegativeButtonText("Cancel")
                .build()
            prompt.authenticate(promptInfo, BiometricPrompt.CryptoObject(cipher))
        }
    }
}

@Composable
private fun SoftAccentIcon(icon: ImageVector) {
    val accent = MaterialTheme.colorScheme.primary
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .size(30.dp)
            .background(accent.copy(alpha = 0.14f), RoundedCornerShape(8.dp)),
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = accent,
            modifier = Modifier.size(18.dp),
        )
    }
}

@Composable
private fun SectionFooter(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(start = 16.dp, end = 16.dp, top = 8.dp),
    )
}

@Composable
private fun SettingsLabeledRow(label: String, value: String) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 52.dp)
            .padding(horizontal = 16.dp),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.weight(1f),
        )
        Text(
            text = value,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun SettingsRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    titleColor: Color = MaterialTheme.colorScheme.onSurface,
    trailing: @Composable RowScope.() -> Unit,
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 60.dp)
            .padding(horizontal = 16.dp, vertical = 10.dp),
    ) {
        SoftAccentIcon(icon)
        Spacer(modifier = Modifier.width(12.dp))
        Column(
            modifier = Modifier
                .weight(1f)
                .alpha(if (enabled) 1f else 0.4f),
        ) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyLarge,
                color = titleColor,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Spacer(modifier = Modifier.width(12.dp))
        trailing()
    }
}

@Composable
private fun SettingsItem(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: (() -> Unit)?,
    value: String? = null,
    action: String? = null,
    cycles: Boolean = false,
    enabled: Boolean = true,
    accentTitle: Boolean = false,
    titleColor: Color = MaterialTheme.colorScheme.onSurface,
) {
    val extra = LocalVaultSpecColors.current
    val resolvedTitleColor = when {
        !enabled -> titleColor
        accentTitle -> MaterialTheme.colorScheme.primary
        else -> titleColor
    }
    SettingsRow(
        icon = icon,
        title = title,
        subtitle = subtitle,
        enabled = enabled,
        titleColor = resolvedTitleColor,
        modifier = if (onClick != null) Modifier.clickable(enabled = enabled, onClick = onClick) else Modifier,
    ) {
        if (value != null) {
            Text(
                text = value,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.primary,
                maxLines = 1,
            )
        }
        if (action != null) {
            Text(
                text = action,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.primary,
                maxLines = 1,
            )
        }
        if (onClick != null) {
            Spacer(modifier = Modifier.width(4.dp))
            Icon(
                imageVector = if (cycles) AppIcons.ChevronsUpDown else AppIcons.ChevronRight,
                contentDescription = null,
                tint = if (cycles) MaterialTheme.colorScheme.primary else extra.tertiaryLabel,
                modifier = Modifier.size(20.dp),
            )
        }
    }
}

@Composable
private fun SettingsToggleItem(
    icon: ImageVector,
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    enabled: Boolean = true,
) {
    SettingsRow(
        icon = icon,
        title = title,
        subtitle = subtitle,
        enabled = enabled,
    ) {
        VaultSwitch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            enabled = enabled,
        )
    }
}

private fun lastBackupLabel(timestamp: Long): String {
    val now = System.currentTimeMillis()
    if (now - timestamp < DateUtils.MINUTE_IN_MILLIS) return "Last backup just now"
    val relative = DateUtils.getRelativeTimeSpanString(timestamp, now, DateUtils.MINUTE_IN_MILLIS)
    return "Last backup " + relative.toString().replaceFirstChar { it.lowercase() }
}

private fun formatTimeout(seconds: Int): String = when (seconds) {
    0 -> "Immediately"
    60 -> "1 min"
    else -> "${seconds / 60} min"
}
