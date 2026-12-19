package com.klyro.ccmanager.domain.model

/**
 * A CC entry as stored locally.
 *
 * @param id stable, source-qualified identifier (for example "curseforge:12345").
 */
data class CcItem(
    val id: String,
    val name: String,
    val creator: String? = null,
    val category: String? = null,
    val description: String? = null,
    val imageUrls: List<String> = emptyList(),
    val fileName: String? = null,
    val sizeBytes: Long? = null,
    val version: String? = null,
    val installStatus: InstallStatus = InstallStatus.UNKNOWN,
    val source: String = SOURCE_LOCAL
) {
    companion object {
        const val SOURCE_LOCAL = "local"
        const val SOURCE_CURSEFORGE = "curseforge"
        const val SOURCE_IMPORT = "import"

        /** Builds a stable, source-qualified identifier. */
        fun stableId(source: String, key: String): String = "$source:$key"
    }
}
