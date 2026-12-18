package com.klyro.ccmanager.data.modmanager

import com.squareup.moshi.Json

/** Minimal contract of the local Mod Manager HTTP protocol. */
data class ModManagerStatusResponse(
    val ok: Boolean? = null,
    val version: String? = null
)

data class ModManagerItemDto(
    val id: String,
    val name: String
)

data class ModManagerBasketRequest(
    val items: List<ModManagerItemDto> = emptyList()
)

data class ModManagerPushResponse(
    val ok: Boolean? = null,
    val transferred: Int? = null
)
