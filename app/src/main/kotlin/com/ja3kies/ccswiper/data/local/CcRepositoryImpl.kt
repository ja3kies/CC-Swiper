package com.klyro.ccmanager.data.local

import com.klyro.ccmanager.domain.model.CcDecision
import com.klyro.ccmanager.domain.model.CcDecisionUpdater
import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.repository.CcRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class CcRepositoryImpl(private val dao: CcDao) : CcRepository {

    override fun observeCatalog(): Flow<List<CcItem>> {
        return dao.observeItems().map { list -> list.map { it.toDomain() } }
    }

    override fun observeDecisions(): Flow<Map<String, CcDecision>> {
        return dao.observeDecisions().map { list ->
            list.associateBy { it.id }.mapValues { it.value.toDomain() }
        }
    }

    override suspend fun upsert(item: CcItem) {
        dao.upsert(CcEntity.fromDomain(item))
        // Guarantee a decision row exists for the entry.
        if (dao.getDecisionById(item.id) == null) {
            dao.upsertDecision(CcDecisionEntity.fromDomain(item.id, CcDecision()))
        }
    }

    override suspend fun updateDecision(
        id: String,
        like: Boolean?,
        dislike: Boolean?,
        favorite: Boolean?,
        inBasket: Boolean?
    ) {
        val current = dao.getDecisionById(id)?.toDomain() ?: CcDecision()
        val updated = CcDecisionUpdater.update(current, like, dislike, favorite, inBasket)
        dao.upsertDecision(CcDecisionEntity.fromDomain(id, updated))
    }

    override suspend fun decisionFor(id: String): CcDecision? {
        return dao.getDecisionById(id)?.toDomain()
    }

    override suspend fun deleteItem(id: String) {
        dao.deleteItem(id)
        dao.deleteDecision(id)
    }
}
