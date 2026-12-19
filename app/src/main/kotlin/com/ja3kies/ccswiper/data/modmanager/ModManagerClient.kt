package com.klyro.ccmanager.data.modmanager

import com.klyro.ccmanager.domain.model.CcItem
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import okhttp3.OkHttpClient

/** Local-only Mod Manager connection (plain HTTP on the LAN). */
interface ModManagerConnection {
    suspend fun isReachable(): Boolean
    suspend fun pushBasket(items: List<CcItem>): Boolean
}

class ModManagerClient(private val host: String, private val port: Int) : ModManagerConnection {

    private val api: ModManagerApi? = createApi(host, port)

    private fun createApi(host: String, port: Int): ModManagerApi? {
        if (host.isBlank() || port <= 0) return null
        val client = OkHttpClient()
        val moshi = Moshi.Builder().add(KotlinJsonAdapterFactory()).build()
        return Retrofit.Builder()
            .baseUrl("http://$host:$port/")
            .client(client)
            .addConverterFactory(MoshiConverterFactory.create(moshi))
            .build()
            .create(ModManagerApi::class.java)
    }

    override suspend fun isReachable(): Boolean {
        val service = api ?: return false
        return try {
            service.status()
            true
        } catch (e: Exception) {
            false
        }
    }

    override suspend fun pushBasket(items: List<CcItem>): Boolean {
        val service = api ?: return false
        return try {
            val request = ModManagerBasketRequest(
                items = items.map { ModManagerItemDto(id = it.id, name = it.name) }
            )
            service.pushBasket(request)
            true
        } catch (e: Exception) {
            false
        }
    }

    companion object {
        fun create(host: String?, port: Int?): ModManagerClient? {
            if (host.isNullOrBlank() || port == null || port <= 0) return null
            return ModManagerClient(host.trim(), port)
        }
    }
}
