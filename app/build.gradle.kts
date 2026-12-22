import java.net.URI
import java.security.MessageDigest
import java.util.Properties
import java.util.zip.ZipInputStream

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
    id("com.google.dagger.hilt.android")
}

// Push notifications for sign-in approvals use Firebase Cloud Messaging. Its config is
// app/google-services.json, downloaded from the Firebase console (Project settings > Your apps >
// com.vaultspec.authenticator). Without it the app still builds and works: approving sign-ins
// falls back to showing requests when the app is opened (platform "none"), with no notification.
if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
} else {
    logger.lifecycle("app/google-services.json not found: building without push notifications for sign-in approvals")
}

val keystorePropertiesFile = rootProject.file("keystore.properties")
val keystoreProperties = Properties().apply {
    if (keystorePropertiesFile.exists()) {
        keystorePropertiesFile.inputStream().use { load(it) }
    }
}

// VaultSpec accounts (version 2): the Rust core and its Kotlin client, from github.com/VaultSpec/vaultspec-account.
// The release is pinned by version and SHA-256 and unpacked into .deps/. A local build can stand in for it with
// account.lib.dir in local.properties (vaultspec-account/ffi/dist/android/vaultspec-account).
val accountLibVersion = "0.1.2"
val accountLibSha256 = "8c3e38bf9323146ad039434091e0a006c0ae415e8c15dea54c48a4fc39556889"
val accountLib: File = rootProject.file("local.properties").takeIf { it.exists() }
    ?.let { file -> Properties().apply { file.inputStream().use { load(it) } } }
    ?.getProperty("account.lib.dir")?.let(::File)
    ?: rootProject.file(".deps/vaultspec-account-$accountLibVersion/vaultspec-account").also { dir ->
        if (dir.resolve("src/main/kotlin").isDirectory) return@also
        val url = "https://github.com/VaultSpec/vaultspec-account/releases/download/v$accountLibVersion/vaultspec-account-android.zip"
        val bytes = URI(url).toURL().openStream().use { it.readBytes() }
        val sum = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
        check(sum == accountLibSha256) { "vaultspec-account-android.zip $accountLibVersion: SHA-256 $sum, expected $accountLibSha256" }
        val root = dir.parentFile.canonicalFile
        ZipInputStream(bytes.inputStream()).use { zip ->
            generateSequence { zip.nextEntry }.forEach { entry ->
                val out = root.resolve(entry.name).canonicalFile
                check(out.path.startsWith(root.path + File.separator)) { "Unexpected path in the archive: ${entry.name}" }
                if (entry.isDirectory) out.mkdirs() else { out.parentFile.mkdirs(); out.writeBytes(zip.readBytes()) }
            }
        }
    }

android {
    namespace = "com.vaultspec.authenticator"
    compileSdk = 36

    signingConfigs {
        if (keystorePropertiesFile.exists()) {
            create("release") {
                storeFile = file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    defaultConfig {
        applicationId = "com.vaultspec.authenticator"
        minSdk = 26
        targetSdk = 36
        versionCode = 17
        versionName = "2.3"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        // VaultSpec Cloud API. To test against a server on this machine from the emulator, build with
        // -PcloudBaseUrl=http://10.0.2.2:8080 (debug builds allow plain HTTP to that address).
        val cloudBaseUrl = (project.findProperty("cloudBaseUrl") as String?) ?: "https://api.vaultspec.in"
        buildConfigField("String", "CLOUD_BASE_URL", "\"$cloudBaseUrl\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.findByName("release")
            ndk {
                debugSymbolLevel = "FULL"
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets["main"].kotlin.directories.add(accountLib.resolve("src/main/kotlin").path)
    sourceSets["main"].jniLibs.directories.add(accountLib.resolve("src/main/jniLibs").path)

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
            excludes += "META-INF/versions/9/OSGI-INF/MANIFEST.MF"
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    // Compose BOM
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    debugImplementation("androidx.compose.ui:ui-tooling")

    // Core
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.navigation:navigation-compose:2.8.5")

    // Hilt
    implementation("com.google.dagger:hilt-android:2.60.1")
    ksp("com.google.dagger:hilt-android-compiler:2.60.1")
    implementation("androidx.hilt:hilt-navigation-compose:1.2.0")

    // Room
    implementation("androidx.room:room-runtime:2.8.5")
    implementation("androidx.room:room-ktx:2.8.5")
    ksp("androidx.room:room-compiler:2.8.5")

    // Biometric
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.fragment:fragment-ktx:1.8.5")

    // CameraX (for QR scanning)
    val cameraxVersion = "1.4.1"
    implementation("androidx.camera:camera-core:$cameraxVersion")
    implementation("androidx.camera:camera-camera2:$cameraxVersion")
    implementation("androidx.camera:camera-lifecycle:$cameraxVersion")
    implementation("androidx.camera:camera-view:$cameraxVersion")

    // ML Kit Barcode
    implementation("com.google.mlkit:barcode-scanning:17.3.0")

    // TOTP
    implementation("dev.turingcomplete:kotlin-onetimepassword:2.4.1")

    // Encrypted SharedPreferences
    implementation("androidx.security:security-crypto:1.0.0")

    // Bouncy Castle for scrypt
    implementation("org.bouncycastle:bcprov-jdk18on:1.79")

    // DocumentFile for SAF backup
    implementation("androidx.documentfile:documentfile:1.0.1")

    // HTTP client for VaultSpec Cloud (same version Coil already brings in)
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    // The account library's bindings call the Rust core through JNA
    implementation("net.java.dev.jna:jna:5.17.0@aar")

    // Firebase Cloud Messaging: sign-in approval notifications (see google-services.json above)
    implementation(platform("com.google.firebase:firebase-bom:35.0.2"))
    implementation("com.google.firebase:firebase-messaging")

    // Gson for JSON serialization
    implementation("com.google.code.gson:gson:2.11.0")

    // Coil for async image loading (favicons)
    implementation("io.coil-kt:coil-compose:2.7.0")

    // Testing
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
}
