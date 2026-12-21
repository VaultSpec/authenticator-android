package com.vaultspec.authenticator.ui.component

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable

/**
 * Whether Android's permission prompt, asked for by this app, is on screen. The prompt pauses the
 * activity, which would otherwise lock the vault under "lock immediately" while the user answers it.
 */
object PermissionPrompt {
    var showing = false
}

/** Asks for a permission without locking the vault. Call what it returns with the permission's name. */
@Composable
fun rememberPermissionRequest(onResult: (Boolean) -> Unit): (String) -> Unit {
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        PermissionPrompt.showing = false
        onResult(granted)
    }
    return { permission ->
        PermissionPrompt.showing = true
        launcher.launch(permission)
    }
}
