package com.vaultspec.authenticator.data

import com.vaultspec.authenticator.data.model.OtpAccount
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class OtpAccountTest {
    private val passLink = "otpauth://totp/VaultSpec%20Pass:alex%40example.com" +
        "?secret=JBSWY3DPEHPK3PXP&issuer=VaultSpec%20Pass&vsapprove=abc123def456ghi789"

    @Test
    fun readsPassApprovalToken() {
        assertEquals("abc123def456ghi789", OtpAccount.approveTokenOf(passLink))
        assertNull(OtpAccount.approveTokenOf("otpauth://totp/GitHub:me?secret=JBSWY3DPEHPK3PXP"))
    }

    @Test
    fun parsesPassLinkAsAnOrdinaryCode() {
        val account = OtpAccount.fromUri(passLink)
        assertEquals(OtpAccount.PASS_ISSUER, account.issuer)
        assertEquals("alex@example.com", account.accountName)
        assertEquals("JBSWY3DPEHPK3PXP", account.secret)
    }
}
