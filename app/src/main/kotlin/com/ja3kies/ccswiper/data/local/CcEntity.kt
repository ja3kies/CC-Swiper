package com.klyro.ccmanager.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus

/** Room entity for a catalogue entry. Image URLs are stored newline-separated. */
@Entity(tableName = "cc_items")
data class CcEntity(
    @PrimaryKey
    val id: String,
    val name: String,
    val creator: String? = null,
    val category: String? = null,
    val description: String? = null,
    val imageUrls: String? = null,
    val fileName: String? = null,
    val sizeBytes: Long? = null,
    val version: String? = null,
    val installStatus: Int = InstallStatus.UNKNOWN.ordinal,
    val source: String = CcItem.SOURCE_LOCAL
) {
    fun toDomain(): CcItem = CcItem(
        id = id,
        name = name,
        creator = creator,
        category = category,
        description = description,
        imageUrls = imageUrls?.split('\n')?.filter { it.isNotBlank() } ?: emptyList(),
        fileName = fileName,
        sizeBytes = sizeBytes,
        version = version,
        installStatus = if (installStatus in InstallStatus.values().indices) InstallStatus.values()[installStatus] else InstallStatus.UNKNOWN,
        source = source
    )

    companion object {
        fun fromDomain(item: CcItem): CcEntity = CcEntity(
            id = item.id,
            name = item.name,
            creator = item.creator,
            category = item.category,
            description = item.description,
            imageUrls = if (item.imageUrls.isEmpty()) null else item.imageUrls.joinToString("\n"),
            fileName = item.fileName,
            sizeBytes = item.sizeBytes,
            version = item.version,
            installStatus = item.installStatus.ordinal,
            source = item.source
        )
    }
}
