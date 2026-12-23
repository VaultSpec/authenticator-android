# VaultSpec Pass: App Store listing (iPhone and iPad)

Bundle ID: `com.vaultspec.pass` · Team: K5KR26N33M · Version 1.0 (build 1) · SKU: `vaultspec-pass-ios`
Extensions in the same build: `com.vaultspec.pass.autofill` (AutoFill), `com.vaultspec.pass.safari` (Safari extension).
The Mac app (`com.vaultspec.pass.mac`) is a separate, directly distributed app: don't add a macOS platform to this record.

## New app (App Store Connect › Apps › +)

- Platforms: iOS
- Name: VaultSpec Pass
- Primary language: English (U.S.)
- Bundle ID: com.vaultspec.pass
- SKU: vaultspec-pass-ios
- User access: Full access

## App information

- Name (30 max): `VaultSpec Pass: Password Vault` (30). Change it from "VaultSpecPass", the name Xcode created the app with. The home-screen name stays "VaultSpec Pass".
- Subtitle (30 max): `Save passwords, passkeys & 2FA` (30). A benefit in plain words, in the style of Apple's own subtitles.
- Category: Productivity · Secondary: Utilities
- Content rights: doesn't contain, show or access third-party content
- Age rating: answer "None" / "No" to every question → 4+
- Privacy policy URL: https://vaultspec.me/privacy/
- License agreement: Apple's standard EULA

## Pricing and availability

- Price: Free · Availability: all countries or regions
- Uncheck "Make this app available on Mac computers with Apple silicon" and "Apple Vision Pro" (the Mac has its own app)

## Version 1.0

### Promotional text (170 max)

```text
VaultSpec Pass remembers every password, passkey and 2FA code, then fills them in with a tap. Sealed on your iPhone with post-quantum encryption that only you can open.
```

### Description (4000 max)

```text
VaultSpec Pass is where your passwords, passkeys and 2FA codes live. It remembers them, fills them in for you, and keeps them sealed with encryption only you can open. A password manager and authenticator in one app, so signing in takes a tap instead of a hunt.

Everything is encrypted on your iPhone before it goes anywhere. Your vault syncs as ciphertext, end to end, so not even VaultSpec can read it.

SIGN IN WITHOUT THE COPY-PASTE
• AutoFill suggests the right login above the keyboard, in apps and in Safari
• Save and use passkeys, so supported sites need no password at all
• A built-in authenticator: one-time codes (TOTP) fill in too, so two-factor sign-in skips the trip to another app
• Unlock with Face ID or Touch ID

ONE ITEM FOR EVERYTHING A SITE NEEDS
Keep the username, password, 2FA code and passkey for an account together in a single login. Add websites, notes and extra fields, and attach files like recovery codes.

MORE THAN PASSWORDS
Credit cards, bank accounts, identities, passports, driving licences, Wi-Fi networks, secure notes, API keys, SSH keys, servers, databases, software licences and crypto wallet recovery phrases. Each has its own fields, so things land where you expect them.

STRONG PASSWORDS, MADE FOR YOU
The password generator makes passwords, usernames and PINs. Pick the length and characters, see how strong the result is, and save it as a login in one step.

BUILT FOR THE LONG HAUL
VaultSpec Pass uses post-quantum encryption, so data copied today can't be unlocked by the quantum computers of tomorrow:
• Vault keys protected with X-Wing (ML-KEM-768 + X25519)
• Items encrypted with AES-256-GCM
• Hybrid signatures with Ed25519 + ML-DSA-65
• Your keys are made from your password on your device, so we never hold the keys to your vault
• Add a second password if you want an extra lock

SHARE WHAT YOU CHOOSE
Organise items into separate vaults, and share one with family or teammates as view-only, can-edit or admin.

ACROSS YOUR APPLE DEVICES
Your vault stays in sync on iPhone, iPad and Mac. On iPad, three columns show your vaults, items and details side by side. On Mac, a native app fills in passwords and passkeys in Safari and your other apps.

SMALL DETAILS THAT ADD UP
• Favourites and search across every vault
• The vault locks itself when you leave, on a timer you set
• Website icons, so you spot the right login at a glance

OPEN SOURCE
The apps and the encryption protocol are open source under GPL-3.0, so anyone can check how your data is protected.
```

### Keywords (100 max, comma-separated, no spaces)

```text
manager,authenticator,otp,totp,autofill,generator,encrypted,secure,login,safe,mfa,ssh,code,key
```
(94 characters, no spaces.)

How the three fields work together: the App Store indexes the name, the subtitle and these keywords, and combines words across them. So "password" (name) + "manager" (keywords) ranks for "password manager", "2FA" + "code" for "2FA code", "2FA" + "authenticator" for "2FA authenticator", "passkeys" + "manager" for "passkey manager", "ssh" + "key" for "SSH key". No word appears in two fields, because a repeat adds nothing. Singular forms also match plurals. Competitors' names are left out: Apple rejects them.

The description and promotional text aren't searched by the App Store, but Google indexes the description, so its first lines carry "password manager", "2FA authenticator", "passkeys" and "encrypted".

### URLs

- Support URL: https://vaultspec.me/pass/ (has the FAQ and support@vaultspec.in)
- Marketing URL: https://vaultspec.me/pass/
- Copyright: 2026 M V S Dhruvesh

### What's new

Leave empty for the first version.

### Product page header (Header and Search Results › Header)

`header-5244x2950.png` (or `header-3840x1646.png`). The name and line sit in the middle so they stay in view however the page crops it; check with Preview.

### Screenshots

- iPhone 6.9" display: `iphone/01-home.png` … `05-new.png` (1320×2868, in this order). Smaller iPhones reuse them.
- iPad 13" display: `ipad/01-item.png` … `04-generator.png` (2064×2752).
Captions and alt text: `alt-text.txt`.

## App Review information

- Sign-in required: yes
- User name / password: the review account from REVIEW_ACCOUNT.txt (authenticator-BE)
- Contact: your name, phone and support@vaultspec.in
- Notes:

```text
VaultSpec Pass is an end-to-end encrypted password manager. Your account is a VaultSpec account.

1. Open VaultSpec Pass and tap Sign In.
2. Enter the email and password above.
3. If the app shows "Approve on your phone", tap "Use a code instead".
4. When asked for the 6-digit code from your email, enter <REVIEW CODE>. No email is sent to this account.
5. Pass unlocks with the same password. The vault contains sample logins, one-time codes and a card.

AutoFill: Settings > General > AutoFill & Passwords > turn on VaultSpec Pass. Then tap a sign-in field in Safari or any app and choose the suggestion above the keyboard.
Safari extension: Settings > Apps > Safari > Extensions > VaultSpec Pass.
Account deletion: Settings tab > Delete Account.

Encryption: the app uses standard algorithms only (AES-256-GCM, X25519, ML-KEM-768, Ed25519, ML-DSA-65, Argon2id, HKDF-SHA256) to protect the user's own data.
```

## App Privacy (App Store Connect › App Privacy)

- Data collection: Yes, we collect data from this app
- Contact Info › Email Address: App Functionality · Linked to the user · Not used for tracking
- Identifiers › User ID: App Functionality · Linked to the user · Not used for tracking
- Nothing else. Vault items are end-to-end encrypted on the device, and VaultSpec can't read them, so Apple doesn't count them as collected. No analytics, crash reporting, advertising or tracking.

These match the privacy manifest in the app (`VaultSpecPass/PrivacyInfo.xcprivacy`).

## Export compliance

The build declares `ITSAppUsesNonExemptEncryption = NO` (standard encryption only), so App Store Connect won't ask per build. If Apple asks: the app uses encryption, only standard algorithms, and only to protect the user's own data.
