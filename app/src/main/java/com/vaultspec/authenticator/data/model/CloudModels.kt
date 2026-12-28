package com.vaultspec.authenticator.data.model

import com.google.gson.annotations.SerializedName

/** Response of a successful sign-in or token refresh. */
data class CloudSession(
    @SerializedName("email") val email: String?,
    @SerializedName("accessToken") val accessToken: String,
    @SerializedName("refreshToken") val refreshToken: String,
)

data class CloudBackupMeta(
    @SerializedName("id") val id: String,
    @SerializedName("keyId") val keyId: String,
    @SerializedName("sizeBytes") val sizeBytes: Int,
    @SerializedName("createdAt") val createdAt: String, // ISO-8601 instant
)

data class CloudBackupList(
    @SerializedName("backups") val backups: List<CloudBackupMeta>,
)

/** A stored backup; [payload] is the JSON of a [BackupPayload]. */
data class CloudBackup(
    @SerializedName("id") val id: String,
    @SerializedName("keyId") val keyId: String,
    @SerializedName("createdAt") val createdAt: String,
    @SerializedName("payload") val payload: String,
)

data class CloudError(
    @SerializedName("error") val error: String?,
    @SerializedName("message") val message: String?,
)

/** A started Scan & Connect pairing: [token] is drawn as the particle code. */
data class CloudPairing(
    @SerializedName("id") val id: String,
    @SerializedName("token") val token: String,
    @SerializedName("expiresAt") val expiresAt: String,
)

data class CloudPairingStatus(
    @SerializedName("status") val status: String, // pending, claimed or expired
)

/** What the new device receives for a scanned code: a session for the account and the vault snapshot. */
data class CloudPairingClaim(
    @SerializedName("email") val email: String,
    @SerializedName("payload") val payload: String,
    @SerializedName("accessToken") val accessToken: String,
    @SerializedName("refreshToken") val refreshToken: String,
)

/** This phone, added as an approver. [secret] identifies it in later calls and is never shown again. */
data class CloudApprover(
    @SerializedName("id") val id: String,
    @SerializedName("secret") val secret: String,
)

/** A sign-in to approve: the person signing in sees one of [choices]. */
data class CloudSignInRequest(
    @SerializedName("id") val id: String,
    @SerializedName("choices") val choices: List<Int>,
    @SerializedName("app") val app: String,
    /** Which product is signing in: pass, mail, drive or account. Missing from older servers: Pass. */
    @SerializedName("product") val product: String? = null,
    @SerializedName("createdAt") val createdAt: String,
    @SerializedName("expiresAt") val expiresAt: String,
)

data class CloudPendingApproval(
    @SerializedName("request") val request: CloudSignInRequest?,
)

/** [status] is "approved" or "denied"; [reason] is "wrong_number" when the wrong number was picked. */
data class CloudApprovalDecision(
    @SerializedName("status") val status: String,
    @SerializedName("reason") val reason: String?,
)

/** A code on this phone that approves sign-ins: Cloud's secret and the push token Cloud has. Never leaves the device. */
data class StoredApprover(
    @SerializedName("secret") val secret: String,
    @SerializedName("pushToken") val pushToken: String?,
)
