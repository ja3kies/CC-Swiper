package com.klyro.ccmanager.data.sync

import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.data.remote.toItems
import com.klyro.ccmanager.domain.repository.CcRepository

/** Source of remote mods (CurseForge for now). */
interface RemoteModSource {
    suspend fun fetchMods(gameId: Int?, search: String?): List<CcItem>?
}

/** Outcome of a catalogue synchronization. */
sealed interface SyncOutcome {
    data object NotRun : SyncOutcome
    object Offline : SyncOutcome
    object NotConfigured : SyncOutcome
    data class Success(val importedCount: Int) : SyncOutcome
    data class Error(val message: String) : SyncOutcome
}

/**
 * Synchronizes remote mods into the local catalogue.
 *
 * The operation is idempotent: entries are upserted by their stable id and
 * existing local decisions are never overwritten or removed.
 */
class CatalogSyncService(
    private val repository: CcRepository,
    private val isOnline: () -> Boolean,
    private val source: RemoteModSource
) {

    suspend fun sync(): SyncOutcome {
        if (!isOnline()) return SyncOutcome.Offline
        val mods = source.fetchMods(null, null) ?: return SyncOutcome.NotConfigured
        mods.forEach { repository.upsert(it) }
        return SyncOutcome.Success(mods.size)
    }
}

/** CurseForge implementation of [RemoteModSource]. */
class CurseForgeRemoteSource(private val apiKey: String?) : RemoteModSource {
    override suspend fun fetchMods(gameId: Int?, search: String?): List<CcItem>? {
        val api = com.klyro.ccmanager.data.remote.CurseForgeClientFactory.create(apiKey) ?: return null
        return try {
            val response = api.search(gameId, null, search)
            response.toItems()
        } catch (e: Exception) {
            null
        }
    }
}
