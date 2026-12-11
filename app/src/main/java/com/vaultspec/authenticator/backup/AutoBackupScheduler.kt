package com.vaultspec.authenticator.backup

import android.content.Context
import android.net.Uri
import com.vaultspec.authenticator.data.prefs.AppPreferencesManager
import com.vaultspec.authenticator.data.repository.TokenRepository
import com.vaultspec.authenticator.data.repository.VaultRepository
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Runs the automatic local and cloud backups on the schedule the user picked.
 *
 * A backup needs the unlocked vault key, so it cannot run while the app is closed. Instead,
 * [runDueBackups] is called whenever the vault is opened and backs up anything whose period has
 * elapsed since its last successful backup.
 */
@Singleton
class AutoBackupScheduler @Inject constructor(
    @ApplicationContext private val context: Context,
    private val prefs: AppPreferencesManager,
    private val vaultRepository: VaultRepository,
    private val backupManager: BackupManager,
    private val cloudBackupManager: CloudBackupManager,
    private val notifier: BackupNotifier,
    private val tokenRepository: TokenRepository,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val running = Mutex()
    private var watching = false

    /** With Auto-sync on, syncs with the cloud now, quietly; failures are retried on the next sync. */
    fun syncCloud() {
        if (!cloudBackupManager.isSyncEnabled) return
        scope.launch { runCatching { cloudBackupManager.sync() } }
    }

    /** From the first call on, with Auto-sync on, syncs a couple of seconds after accounts are added or deleted. */
    @OptIn(FlowPreview::class)
    @Synchronized
    fun watchForChanges() {
        if (watching) return
        watching = true
        scope.launch {
            tokenRepository.observeAll()
                .map { entries -> entries.map { it.id }.toSet() }
                .distinctUntilChanged()
                .drop(1)
                .debounce(2_000)
                .collect { if (cloudBackupManager.isSyncEnabled) runCatching { cloudBackupManager.sync() } }
        }
    }

    /** Starts any backups that are due. Returns immediately; failures are retried on the next call. */
    fun runDueBackups() {
        scope.launch {
            if (!running.tryLock()) return@launch
            try {
                runLocalIfDue()
                runCloudIfDue()
            } finally {
                running.unlock()
            }
        }
    }

    private suspend fun runLocalIfDue() {
        if (!prefs.autoBackupEnabled) return
        val folderUri = prefs.backupFolderUri ?: return
        val password = prefs.backupPassword ?: return
        val masterKey = vaultRepository.masterKey ?: return
        if (!isDue(prefs.localLastBackupAt, prefs.localBackupPeriodDays)) return
        try {
            backupManager.createBackup(context, Uri.parse(folderUri), password, masterKey)
            notifier.localBackupDone()
        } catch (_: Exception) {
            // Left as due; tried again the next time the vault is opened
        }
    }

    /**
     * Backs up when due (or a failed one is pending). With Auto-sync on, syncs every time the vault opens; the
     * notification still only says so when a scheduled backup was due.
     */
    private suspend fun runCloudIfDue() {
        if (!cloudBackupManager.isEnabled) return
        val due = isDue(prefs.cloudLastBackupAt, prefs.cloudBackupPeriodDays)
        if (!due && !prefs.cloudBackupPending && !cloudBackupManager.isSyncEnabled) return
        try {
            cloudBackupManager.backupNow()
            if (due) notifier.cloudBackupDone()
        } catch (_: Exception) {
            // sync() marked it pending; tried again the next time the vault is opened
        }
    }

    private fun isDue(lastBackupAt: Long, periodDays: Int): Boolean {
        val elapsed = System.currentTimeMillis() - lastBackupAt
        // A clock set backwards makes elapsed negative: treat that as due rather than waiting
        return lastBackupAt == 0L || elapsed < 0 || elapsed >= TimeUnit.DAYS.toMillis(periodDays.toLong())
    }

    companion object {
        /** Selectable backup periods, in days. */
        val PERIODS = listOf(1, 7, 14, 30)

        fun nextPeriod(current: Int): Int = PERIODS[(PERIODS.indexOf(current) + 1) % PERIODS.size]

        fun periodLabel(days: Int): String = if (days == 1) "Every day" else "Every $days days"
    }
}
