package com.klyro.ccmanager.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

@Dao
interface CcDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(item: CcEntity)

    @Query("SELECT * FROM cc_items")
    fun observeItems(): Flow<List<CcEntity>>

    @Query("SELECT * FROM cc_decisions")
    fun observeDecisions(): Flow<List<CcDecisionEntity>>

    @Query("SELECT * FROM cc_items WHERE id = :id")
    suspend fun getItemById(id: String): CcEntity?

    @Query("SELECT * FROM cc_decisions WHERE id = :id")
    suspend fun getDecisionById(id: String): CcDecisionEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDecision(decision: CcDecisionEntity)

    @Query("DELETE FROM cc_items WHERE id = :id")
    suspend fun deleteItem(id: String)

    @Query("DELETE FROM cc_decisions WHERE id = :id")
    suspend fun deleteDecision(id: String)
}
