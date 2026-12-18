package com.klyro.ccmanager.data.remote

import com.squareup.moshi.Json

/** Minimal, versioned contract of the CurseForge v1 search endpoint. */
data class CurseForgeModDto(
    @Json(name = "id") val id: Long,
    @Json(name = "name") val name: String,
    @Json(name = "summary") val summary: String? = null,
    @Json(name = "owner") val owner: String? = null,
    @Json(name = "downloadUrl") val downloadUrl: String? = null,
    @Json(name = "images") val images: List<CurseForgeImageDto> = emptyList()
)

data class CurseForgeImageDto(
    @Json(name = "url") val url: String? = null,
    @Json(name = "id") val id: Long? = null
)

data class CurseForgeSearchResponse(
    val data: List<CurseForgeModDto> = emptyList()
)
