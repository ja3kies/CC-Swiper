package com.klyro.ccmanager.data.remote

import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus

/** Maps a CurseForge API response to catalogue entries. */
fun CurseForgeSearchResponse.toItems(): List<CcItem> {
    return data.map { dto ->
        CcItem(
            id = CcItem.stableId(CcItem.SOURCE_CURSEFORGE, dto.id.toString()),
            name = dto.name,
            creator = dto.owner,
            description = dto.summary,
            imageUrls = dto.images.mapNotNull { it.url }.filter { it.isNotBlank() },
            fileName = dto.downloadUrl?.substringAfterLast('/'),
            version = null,
            installStatus = InstallStatus.UNKNOWN,
            source = CcItem.SOURCE_CURSEFORGE
        )
    }
}
