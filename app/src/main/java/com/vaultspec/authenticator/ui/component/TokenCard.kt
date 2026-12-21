package com.vaultspec.authenticator.ui.component

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.widget.Toast
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vaultspec.authenticator.ui.theme.LocalVaultSpecColors
import com.vaultspec.authenticator.ui.theme.VaultSpecDimens

/**
 * Account row matching iOS [AccountCard]: glass panel, icon + countdown on top,
 * full large code + eye/copy glyph below.
 */
@Composable
fun TokenCard(
    issuer: String,
    accountName: String,
    code: String,
    secondsRemaining: Int,
    period: Int,
    modifier: Modifier = Modifier,
    isRevealed: Boolean = true,
    isHighlighted: Boolean = false,
    tapCopies: Boolean = true,
    onTap: (() -> Unit)? = null,
) {
    val context = LocalContext.current
    val extra = LocalVaultSpecColors.current
    val shape = VaultSpecDimens.CardShape

    val urgencyColor = when {
        secondsRemaining <= 5 -> extra.red
        secondsRemaining <= 10 -> extra.orange
        else -> MaterialTheme.colorScheme.primary
    }

    val highlightBorder by animateColorAsState(
        targetValue = when {
            isHighlighted -> MaterialTheme.colorScheme.primary
            else -> extra.glassBorder
        },
        label = "highlight",
    )

    val codeColor = if (isRevealed) {
        extra.codeText
    } else {
        MaterialTheme.colorScheme.onSurfaceVariant
    }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(MaterialTheme.colorScheme.surface)
            .border(if (isHighlighted) 2.5.dp else 1.dp, highlightBorder, shape)
            .clickable {
                if (onTap != null) onTap() else copyToClipboard(context, code)
            }
            .padding(VaultSpecDimens.CardPadding),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth(),
        ) {
            ServiceIcon(issuer = issuer, size = 46.dp)
            Spacer(modifier = Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = issuer,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (accountName.isNotBlank()) {
                    Text(
                        text = accountName,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            Spacer(modifier = Modifier.width(8.dp))
            CountdownIndicator(
                secondsRemaining = secondsRemaining,
                totalSeconds = period,
                size = 40.dp,
                strokeWidth = 3.5.dp,
                progressColor = urgencyColor,
                backgroundColor = Color.Gray.copy(alpha = 0.28f),
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(
                text = if (isRevealed) formatCode(code) else hiddenDots(code.length),
                style = MaterialTheme.typography.displayMedium.copy(
                    fontSize = 40.sp,
                    fontWeight = FontWeight.SemiBold,
                    fontFeatureSettings = "tnum",
                    letterSpacing = (-0.5).sp,
                ),
                color = codeColor,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Visible,
            )
            Spacer(modifier = Modifier.weight(1f))
            if (!isRevealed || tapCopies) {
                Icon(
                    imageVector = if (isRevealed) AppIcons.Copy else AppIcons.Eye,
                    contentDescription = if (isRevealed) "Copy code" else "Reveal code",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier
                        .size(22.dp)
                        .clickable(role = Role.Button) {
                            if (isRevealed) copyToClipboard(context, code)
                            else onTap?.invoke()
                        },
                )
            }
        }
    }
}

private fun formatCode(code: String): String = when (code.length) {
    6 -> "${code.substring(0, 3)} ${code.substring(3)}"
    8 -> "${code.substring(0, 4)} ${code.substring(4)}"
    else -> code
}

private fun hiddenDots(digits: Int): String {
    val n = if (digits in 1..12) digits else 6
    val dots = "•".repeat(n)
    return when (n) {
        6 -> "${dots.substring(0, 3)} ${dots.substring(3)}"
        8 -> "${dots.substring(0, 4)} ${dots.substring(4)}"
        else -> dots
    }
}

private fun copyToClipboard(context: Context, code: String) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    clipboard.setPrimaryClip(ClipData.newPlainText("TOTP Code", code))
    Toast.makeText(context, "Code copied", Toast.LENGTH_SHORT).show()
    Handler(Looper.getMainLooper()).postDelayed({
        try {
            clipboard.setPrimaryClip(ClipData.newPlainText("", ""))
        } catch (_: Exception) { }
    }, 30_000)
}
