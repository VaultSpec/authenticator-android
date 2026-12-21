package com.vaultspec.authenticator.ui.theme

import androidx.compose.ui.graphics.Color

// ── Accent & semantic colors (aligned with iOS AccentColor) ──
val AccentLight = Color(0xFF0A7CFF)
val AccentDark = Color(0xFF308EFF)

val RedLight = Color(0xFFFF3B30)
val RedDark = Color(0xFFFF453A)
val OrangeLight = Color(0xFFFF9500)
val OrangeDark = Color(0xFFFF9F0A)
val GreenLight = Color(0xFF34C759)
val GreenDark = Color(0xFF30D158)
val IndigoLight = Color(0xFF5856D6)
val IndigoDark = Color(0xFF5E5CE6)
val TealLight = Color(0xFF30B0C7)
val TealDark = Color(0xFF40C8E0)
val PinkLight = Color(0xFFFF2D55)
val PinkDark = Color(0xFFFF375F)
val GrayLight = Color(0xFF8E8E93)
val GrayDark = Color(0xFF8E8E93)

// Warm amber for TOTP digits on dark backgrounds
val CodeAmberDark = Color(0xFFFFB84D)

// ── Light palette — mesh shows through; glass cards sit on top ──
val LightBackground = Color(0xFFDCE8FF)          // mesh base (window flash)
val LightSurface = Color(0xE6FFFFFF)             // ~90% white glass
val LightGlass = Color(0xB3FFFFFF)               // ~70% white for chips / controls
val LightGlassBorder = Color(0x66FFFFFF)
val LightFill = Color(0x99FFFFFF)
val LightFillOnSurface = Color(0x14000000)
val LightSeparator = Color(0x33000000)
val LightLabel = Color(0xFF000000)
val LightSecondaryLabel = Color(0xFF6C6C72)
val LightTertiaryLabel = Color(0xFFAEAEB2)

// ── Dark palette — deep navy mesh + elevated glass (opaque enough to hide swipe layers) ──
val DarkBackground = Color(0xFF080C1C)           // mesh base
val DarkSurface = Color(0xE6222A3E)              // ~90% navy glass
val DarkGlass = Color(0xCC2A3348)
val DarkGlassBorder = Color(0x33FFFFFF)
val DarkFill = Color(0x992A3348)
val DarkFillOnSurface = Color(0x33FFFFFF)
val DarkSeparator = Color(0x33FFFFFF)
val DarkLabel = Color(0xFFFFFFFF)
val DarkSecondaryLabel = Color(0xFF98989F)
val DarkTertiaryLabel = Color(0xFF636366)

// ── Pitch Black (AMOLED) — still mesh-friendly, darker glass ──
val PitchBlackBackground = Color(0xFF000000)
val PitchBlackSurface = Color(0xE6141824)
val PitchBlackGlass = Color(0xCC1A2030)
val PitchBlackGlassBorder = Color(0x28FFFFFF)
val PitchBlackFill = Color(0x991A2030)
val PitchBlackFillOnSurface = Color(0x28FFFFFF)
val PitchBlackSeparator = Color(0x28FFFFFF)

// Mesh gradient stops (iOS Backdrop.swift)
val MeshDarkA = Color(0xFF080D24)
val MeshDarkB = Color(0xFF0F2970)
val MeshDarkC = Color(0xFF050A1F)
val MeshDarkD = Color(0xFF261461)
val MeshDarkE = Color(0xFF005CD1)
val MeshDarkF = Color(0xFF05385C)
val MeshDarkG = Color(0xFF050817)
val MeshDarkH = Color(0xFF0D1F4D)
val MeshDarkI = Color(0xFF1F0A3D)

val MeshLightA = Color(0xFFDBE8FF)
val MeshLightB = Color(0xFF9EC7FF)
val MeshLightC = Color(0xFFE6E0FF)
val MeshLightD = Color(0xFFC7B8FF)
val MeshLightE = Color(0xFF5C99FF)
val MeshLightF = Color(0xFFA8E6FA)
val MeshLightG = Color(0xFFEDF2FF)
val MeshLightH = Color(0xFFB3D1FF)
val MeshLightI = Color(0xFFE0D6FF)
