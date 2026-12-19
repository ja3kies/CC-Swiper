package com.klyro.ccmanager.data.remote

import retrofit2.http.GET
import retrofit2.http.Query

interface CurseForgeApi {
    @GET("v1/mods/search")
    suspend fun search(
        @Query("gameId") gameId: Int?,
        @Query("classId") classId: Int?,
        @Query("search") search: String?
    ): CurseForgeSearchResponse
}
