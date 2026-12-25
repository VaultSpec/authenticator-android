package com.vaultspec.authenticator.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.vaultspec.authenticator.R

// IBM Plex Sans for all text, titles in its heavier weights, and IBM Plex Mono for codes, passwords and keys
// (SIL Open Font Licence, see assets/licenses/). Plex Sans ships as one variable font; each weight sets its axis.
@OptIn(ExperimentalTextApi::class)
private fun plexSans(weight: FontWeight) = Font(
    R.font.ibm_plex_sans,
    weight,
    variationSettings = FontVariation.Settings(FontVariation.weight(weight.weight)),
)

val PlexSans = FontFamily(
    plexSans(FontWeight.Normal),
    plexSans(FontWeight.Medium),
    plexSans(FontWeight.SemiBold),
    plexSans(FontWeight.Bold),
)

val PlexMono = FontFamily(
    Font(R.font.ibm_plex_mono_regular, FontWeight.Normal),
    Font(R.font.ibm_plex_mono_bold, FontWeight.Bold),
)

private fun style(size: Int, line: Int, weight: FontWeight, tracking: Double = 0.0) = TextStyle(
    fontFamily = PlexSans,
    fontWeight = weight,
    fontSize = size.sp,
    lineHeight = line.sp,
    letterSpacing = tracking.sp,
)

/** One-time codes, passwords, secret and recovery keys: Plex Mono, every figure the same width. */
fun TextStyle.mono(): TextStyle = copy(fontFamily = PlexMono, fontFeatureSettings = "tnum", letterSpacing = 0.sp)

val VaultSpecTypography = Typography(
    // TOTP code
    displayMedium = style(30, 36, FontWeight.Bold).mono(),
    // Large title
    displaySmall = style(34, 41, FontWeight.Bold, -0.4),
    // Title 1
    headlineLarge = style(28, 34, FontWeight.Bold, -0.3),
    // Title 2
    headlineMedium = style(22, 28, FontWeight.Bold, -0.2),
    // Title 3
    headlineSmall = style(20, 26, FontWeight.SemiBold, -0.1),
    titleLarge = style(20, 26, FontWeight.SemiBold, -0.1),
    // Headline
    titleMedium = style(17, 22, FontWeight.SemiBold),
    titleSmall = style(15, 20, FontWeight.SemiBold),
    // Body
    bodyLarge = style(17, 23, FontWeight.Normal),
    // Subheadline
    bodyMedium = style(15, 21, FontWeight.Normal),
    // Footnote
    bodySmall = style(13, 18, FontWeight.Normal),
    labelLarge = style(15, 20, FontWeight.Medium),
    labelMedium = style(13, 18, FontWeight.Medium),
    // Caption
    labelSmall = style(12, 16, FontWeight.Normal),
)
