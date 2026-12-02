package com.vaultspec.authenticator.approval

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.suspendCancellableCoroutine
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.resume

/**
 * This phone's Firebase Cloud Messaging token, for sign-in request notifications.
 *
 * FCM only works when the build has a google-services.json (see app/build.gradle.kts). Without one,
 * or without Google Play services, the platform is "none": requests still appear whenever the app
 * is opened, just without a notification.
 */
@Singleton
class PushTokens @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    data class Token(val platform: String, val token: String?)

    /** "fcm" when this build can receive pushes, else "none". */
    val platform: String get() = if (configured) "fcm" else "none"

    private val configured: Boolean
        get() = runCatching { FirebaseApp.getApps(context).isNotEmpty() }.getOrDefault(false)

    suspend fun current(): Token {
        if (!configured) return Token("none", null)
        val token = runCatching {
            suspendCancellableCoroutine<String?> { cont ->
                FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
                    cont.resume(if (task.isSuccessful) task.result else null)
                }
            }
        }.getOrNull()
        return if (token != null) Token("fcm", token) else Token("none", null)
    }
}
