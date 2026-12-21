package com.vaultspec.authenticator

import com.vaultspec.authenticator.backup.CloudBackupManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

class CloudSyncMergeTest {
    private fun merge(local: List<String>, remote: List<String>, base: List<String>): List<String> {
        val (kept, incoming) = CloudBackupManager.merge(local, remote, base.toSet(), { it })
        return local.filter { it in kept } + incoming
    }

    @Test fun firstSyncKeepsBothSides() = assertEquals(listOf("A", "B", "C"), merge(listOf("A", "B"), listOf("B", "C"), emptyList()))

    @Test fun accountAddedElsewhereArrives() = assertEquals(listOf("A", "B"), merge(listOf("A"), listOf("A", "B"), listOf("A")))

    @Test fun accountAddedHereStays() = assertEquals(listOf("A", "B"), merge(listOf("A", "B"), listOf("A"), listOf("A")))

    @Test fun accountDeletedElsewhereGoes() = assertEquals(listOf("A"), merge(listOf("A", "B"), listOf("A"), listOf("A", "B")))

    @Test fun accountDeletedHereStaysDeleted() = assertEquals(listOf("A"), merge(listOf("A"), listOf("A", "B"), listOf("A", "B")))

    @Test fun addsAndDeletesOnBothSidesCombine() =
        // Here: deleted B, added C. Elsewhere: added D.
        assertEquals(listOf("A", "C", "D"), merge(listOf("A", "C"), listOf("A", "B", "D"), listOf("A", "B")))

    @Test fun identityIgnoresCaseSpacesAndPadding() = assertEquals(
        CloudBackupManager.identity("GitHub", "Me", "jbsw y3dp ehpk 3pxp"),
        CloudBackupManager.identity("github", "me", "JBSWY3DPEHPK3PXP=="),
    )

    @Test fun fingerprintsHideTheAccount() {
        val print = CloudBackupManager.fingerprint("github|me|JBSWY3DPEHPK3PXP", ByteArray(32) { 7 })
        assertEquals(64, print.length)
        assertFalse(print.contains("JBSWY3DP"))
    }
}
