package com.vaultspec.authenticator.ui.component

import android.content.Context
import android.provider.Settings
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import com.vaultspec.authenticator.ui.theme.MeshDarkA
import com.vaultspec.authenticator.ui.theme.MeshDarkB
import com.vaultspec.authenticator.ui.theme.MeshDarkC
import com.vaultspec.authenticator.ui.theme.MeshDarkD
import com.vaultspec.authenticator.ui.theme.MeshDarkE
import com.vaultspec.authenticator.ui.theme.MeshDarkF
import com.vaultspec.authenticator.ui.theme.MeshDarkG
import com.vaultspec.authenticator.ui.theme.MeshDarkH
import com.vaultspec.authenticator.ui.theme.MeshDarkI
import com.vaultspec.authenticator.ui.theme.MeshLightA
import com.vaultspec.authenticator.ui.theme.MeshLightB
import com.vaultspec.authenticator.ui.theme.MeshLightD
import com.vaultspec.authenticator.ui.theme.MeshLightE
import com.vaultspec.authenticator.ui.theme.MeshLightF
import com.vaultspec.authenticator.ui.theme.MeshLightH
import com.vaultspec.authenticator.ui.theme.MeshLightI
import com.vaultspec.authenticator.ui.theme.PitchBlackBackground
import kotlin.math.cos
import kotlin.math.sin

/**
 * Slowly drifting colour field behind every screen — approximates iOS [Backdrop] mesh.
 * Animation pauses when the system Reduce Motion preference is on.
 */
@Composable
fun MeshBackdrop(
    modifier: Modifier = Modifier,
    darkTheme: Boolean = isSystemInDarkTheme(),
    pitchBlack: Boolean = false,
) {
    val context = LocalContext.current
    val reduceMotion = remember(context) { context.isReduceMotionEnabled() }
    val colors = remember(darkTheme, pitchBlack) {
        when {
            pitchBlack && darkTheme -> PitchMeshColors
            darkTheme -> DarkMeshColors
            else -> LightMeshColors
        }
    }

    val t = if (reduceMotion) {
        0f
    } else {
        val transition = rememberInfiniteTransition(label = "mesh")
        transition.animateFloat(
            initialValue = 0f,
            targetValue = (Math.PI * 2).toFloat(),
            animationSpec = infiniteRepeatable(
                animation = tween(durationMillis = 28_000, easing = LinearEasing),
                repeatMode = RepeatMode.Restart,
            ),
            label = "mesh_phase",
        ).value
    }

    Canvas(modifier = modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height

        // Base fill
        drawRect(colors.base)

        fun blob(cx: Float, cy: Float, radius: Float, color: Color, alpha: Float = 0.85f) {
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(color.copy(alpha = alpha), color.copy(alpha = 0f)),
                    center = Offset(cx, cy),
                    radius = radius,
                ),
                radius = radius,
                center = Offset(cx, cy),
            )
        }

        fun wave(speed: Float, phase: Float, amount: Float): Float =
            sin(t * speed + phase) * amount

        // 3×3-ish control points drifting like iOS MeshGradient
        blob(
            cx = w * (0.15f + wave(0.21f, 0f, 0.08f)),
            cy = h * (0.12f + wave(0.17f, 1f, 0.06f)),
            radius = w * 0.72f,
            color = colors.c1,
        )
        blob(
            cx = w * (0.82f + wave(0.13f, 2f, 0.07f)),
            cy = h * (0.18f + wave(0.19f, 3f, 0.05f)),
            radius = w * 0.65f,
            color = colors.c2,
        )
        blob(
            cx = w * (0.5f + wave(0.23f, 1.5f, 0.1f)),
            cy = h * (0.45f + wave(0.19f, 0.8f, 0.1f)),
            radius = w * 0.9f,
            color = colors.c3,
            alpha = 0.75f,
        )
        blob(
            cx = w * (0.2f + wave(0.15f, 4f, 0.08f)),
            cy = h * (0.78f + wave(0.21f, 2.2f, 0.06f)),
            radius = w * 0.7f,
            color = colors.c4,
        )
        blob(
            cx = w * (0.78f + wave(0.17f, 5f, 0.07f)),
            cy = h * (0.85f + wave(0.13f, 1.1f, 0.05f)),
            radius = w * 0.68f,
            color = colors.c5,
        )
        // Soft center bloom
        blob(
            cx = w * (0.5f + cos(t.toDouble() * 0.4).toFloat() * 0.05f),
            cy = h * (0.55f + sin(t.toDouble() * 0.35).toFloat() * 0.04f),
            radius = w * 0.55f,
            color = colors.bloom,
            alpha = 0.55f,
        )
    }
}

private data class MeshColors(
    val base: Color,
    val c1: Color,
    val c2: Color,
    val c3: Color,
    val c4: Color,
    val c5: Color,
    val bloom: Color,
)

private val DarkMeshColors = MeshColors(
    base = MeshDarkA,
    c1 = MeshDarkB,
    c2 = MeshDarkD,
    c3 = MeshDarkE,
    c4 = MeshDarkF,
    c5 = MeshDarkI,
    bloom = MeshDarkH,
)

private val LightMeshColors = MeshColors(
    base = MeshLightA,
    c1 = MeshLightB,
    c2 = MeshLightD,
    c3 = MeshLightE,
    c4 = MeshLightF,
    c5 = MeshLightI,
    bloom = MeshLightH,
)

private val PitchMeshColors = MeshColors(
    base = PitchBlackBackground,
    c1 = MeshDarkC,
    c2 = MeshDarkG,
    c3 = MeshDarkE.copy(alpha = 0.7f),
    c4 = MeshDarkF,
    c5 = MeshDarkI,
    bloom = MeshDarkH,
)

private fun Context.isReduceMotionEnabled(): Boolean {
    return try {
        Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    } catch (_: Exception) {
        false
    }
}
