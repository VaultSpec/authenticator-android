package com.vaultspec.authenticator.approval

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.vaultspec.authenticator.MainActivity
import com.vaultspec.authenticator.R
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Receives sign-in requests from VaultSpec Cloud. Messages are data-only
 * ({title, body, type, requestId}) so the notification is built here, in a high-importance channel.
 * They carry no personal data: the app fetches the request itself when opened.
 */
@AndroidEntryPoint
class SignInRequestService : FirebaseMessagingService() {

    @Inject lateinit var approvals: ApprovalManager

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onNewToken(token: String) {
        scope.launch { runCatching { approvals.onPushToken(token) } }
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val data = message.data
        if (data["type"] == TYPE_SIGN_IN_NOTICE && approvals.hasApprovers) {
            showNotice(this, data["title"] ?: "New sign-in", data["body"] ?: "Someone just signed in to your VaultSpec account.")
            return
        }
        if (data["type"] != TYPE_SIGN_IN_REQUEST || !approvals.hasApprovers) return
        showNotification(
            this,
            title = data["title"] ?: "Sign-in request",
            body = data["body"] ?: "Open to approve signing in to VaultSpec Pass.",
            requestId = data["requestId"],
        )
        // If the app is open, show the request straight away
        scope.launch { approvals.refresh() }
    }

    companion object {
        const val TYPE_SIGN_IN_REQUEST = "sign_in_request"
        /** A sign-in that already happened (an emailed code, or a request approved here): just a heads-up. */
        const val TYPE_SIGN_IN_NOTICE = "sign_in_notice"
        private const val NOTICE_CHANNEL_ID = "sign_in_alerts"
        const val EXTRA_REQUEST_ID = "sign_in_request_id"
        private const val CHANNEL_ID = "sign_in_requests"
        private const val NOTIFICATION_ID = 2001

        fun createChannel(context: Context) {
            context.getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "Sign-in requests", NotificationManager.IMPORTANCE_HIGH).apply {
                    description = "Asks you to approve signing in to VaultSpec Pass"
                }
            )
        }

        /** A "new sign-in" heads-up in its own channel, so it can be silenced without missing requests. */
        private fun showNotice(context: Context, title: String, body: String) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
                PackageManager.PERMISSION_GRANTED
            ) return
            context.getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(NOTICE_CHANNEL_ID, "New sign-ins", NotificationManager.IMPORTANCE_DEFAULT).apply {
                    description = "Tells you when your VaultSpec account signs in somewhere"
                }
            )
            val open = PendingIntent.getActivity(
                context, 1,
                Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
            )
            val notification = NotificationCompat.Builder(context, NOTICE_CHANNEL_ID)
                .setSmallIcon(R.drawable.vaultspec_logo_mask)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setCategory(NotificationCompat.CATEGORY_STATUS)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .setContentIntent(open)
                .setAutoCancel(true)
                .build()
            try {
                NotificationManagerCompat.from(context).notify((System.currentTimeMillis() % Int.MAX_VALUE).toInt(), notification)
            } catch (_: SecurityException) {
                // Permission revoked between the check and the post
            }
        }

        /** Removes the notification once the request has been answered. */
        fun cancelNotification(context: Context) {
            NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
        }

        private fun showNotification(context: Context, title: String, body: String, requestId: String?) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
                PackageManager.PERMISSION_GRANTED
            ) return
            createChannel(context)
            val open = PendingIntent.getActivity(
                context, 0,
                Intent(context, MainActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    .putExtra(EXTRA_REQUEST_ID, requestId),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
            )
            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.vaultspec_logo_mask)
                .setContentTitle(title)
                .setContentText(body)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setTimeoutAfter(5 * 60 * 1000L)
                .setContentIntent(open)
                .setAutoCancel(true)
                .build()
            try {
                NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification)
            } catch (_: SecurityException) {
                // Permission revoked between the check and the post
            }
        }
    }
}
