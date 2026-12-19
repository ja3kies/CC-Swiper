package com.klyro.ccmanager.data.modmanager

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

interface ModManagerApi {
    @GET("api/status")
    suspend fun status(): ModManagerStatusResponse

    @POST("api/basket")
    suspend fun pushBasket(@Body request: ModManagerBasketRequest): ModManagerPushResponse
}
