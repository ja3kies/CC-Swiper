package com.klyro.ccmanager.data.remote

import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import okhttp3.OkHttpClient

/** Creates the CurseForge Retrofit service. The API key is injected as a header and never stored in the repo. */
object CurseForgeClientFactory {
    const val CURSEFORGE_BASE_URL = "https://api.curseforge.com/"

    fun create(apiKey: String?): CurseForgeApi? {
        if (apiKey.isNullOrBlank()) return null
        val client = OkHttpClient.Builder()
            .addInterceptor { chain ->
                val request = chain.request().newBuilder()
                    .header("x-api-key", apiKey)
                    .build()
                chain.proceed(request)
            }
            .build()
        val moshi = Moshi.Builder().add(KotlinJsonAdapterFactory()).build()
        return Retrofit.Builder()
            .baseUrl(CURSEFORGE_BASE_URL)
            .client(client)
            .addConverterFactory(MoshiConverterFactory.create(moshi))
            .build()
            .create(CurseForgeApi::class.java)
    }
}
