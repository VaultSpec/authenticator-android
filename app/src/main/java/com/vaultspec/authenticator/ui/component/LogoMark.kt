package com.vaultspec.authenticator.ui.component

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Twelve rounded bars — same geometry as iOS [LogoMark] and the website mark.
 * Drawn in an 84×88 logical frame (iOS Canvas), scaled to [size].
 */
@Composable
fun LogoMark(
    modifier: Modifier = Modifier,
    size: Dp = 88.dp,
    color: Color = MaterialTheme.colorScheme.onBackground,
) {
    Canvas(modifier = modifier.size(size)) {
        val scale = minOf(this.size.width, this.size.height) / 84f
        val originX = (this.size.width - 84f * scale) / 2f - 12f * scale
        val originY = (this.size.height - 88f * scale) / 2f - 10f * scale
        for ((cx, height) in BARS) {
            val w = 4f * scale
            val h = height * scale
            val x = originX + (cx - 2f) * scale
            val y = originY + (54f - height / 2f) * scale
            drawRoundRect(
                color = color,
                topLeft = Offset(x, y),
                size = Size(w, h),
                cornerRadius = CornerRadius(2f * scale, 2f * scale),
            )
        }
    }
}

/** Center-x and height for each bar in the 84×88 iOS frame. */
private val BARS = listOf(
    21f to 34f, 27f to 42f, 33f to 52f, 39f to 62f, 45f to 72f, 51f to 78f,
    57f to 78f, 63f to 72f, 69f to 62f, 75f to 52f, 81f to 42f, 87f to 34f,
)
