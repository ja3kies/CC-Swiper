package com.klyro.ccmanager.domain.repository

import com.klyro.ccmanager.domain.model.CcDecision
import com.klyro.ccmanager.domain.model.CcItem
import kotlinx.coroutines.flow.Flow

/** Local, offline-first source of truth for catalogue entries and user decisions. */
interface CcRepository {
    fun observeCatalog(): Flow<List<CcItem>>
    fun observeDecisions(): Flow<Map<String, CcDecision>>

    suspend fun upsert(item: CcItem)
    suspend fun updateDecision(
        id: String,
        like: Boolean?,
        dislike: Boolean?,
        favorite: Boolean?,
        inBasket: Boolean?
    )
    suspend fun decisionFor(id: String): CcDecision?
    suspend fun deleteItem(id: String)
}
