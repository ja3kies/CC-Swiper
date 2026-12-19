package com.klyro.ccmanager.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(entities = [CcEntity::class, CcDecisionEntity::class], version = 1, exportSchema = false)
abstract class CcDatabase : RoomDatabase() {
    abstract fun ccDao(): CcDao

    companion object {
        private const val DATABASE_NAME = "cc_swiper.db"

        @Volatile
        private var INSTANCE: CcDatabase? = null

        fun getInstance(context: Context): CcDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    CcDatabase::class.java,
                    DATABASE_NAME
                ).build().also { INSTANCE = it }
            }
        }
    }
}
