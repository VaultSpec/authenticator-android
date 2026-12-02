plugins {
    id("com.android.application") version "9.2.1" apply false
    // AGP 9 compiles Kotlin itself; this only pins the Kotlin version it uses
    id("org.jetbrains.kotlin.android") version "2.4.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.4.21" apply false
    id("com.google.devtools.ksp") version "2.3.12" apply false
    id("com.google.dagger.hilt.android") version "2.60.1" apply false
    // Firebase Cloud Messaging config for sign-in approval notifications; applied by :app only
    // when app/google-services.json is present
    id("com.google.gms.google-services") version "4.4.4" apply false
}
