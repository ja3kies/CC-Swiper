package com.klyro.ccmanager.data.import

import com.klyro.ccmanager.domain.model.CcItem
import java.io.ByteArrayInputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream

/** Result of importing a ".package" file. */
data class PackageImportResult(
    val item: CcItem?,
    val entryNames: List<String>
)

/** Imports Sims 4 ".package" files (ZIP archives) into catalogue entries. */
object PackageImporter {

    fun parse(fileName: String, bytes: ByteArray): PackageImportResult? {
        if (!looksLikeZip(bytes)) return null
        val entryNames = mutableListOf<String>()
        val zip = ZipInputStream(ByteArrayInputStream(bytes))
        try {
            while (true) {
                val entry: ZipEntry? = zip.getNextEntry()
                if (entry == null) break
                entryNames.add(entry.name)
                zip.closeEntry()
            }
            val name = fileName.substringBeforeLast('.')
            val item = CcItem(
                id = CcItem.stableId(CcItem.SOURCE_IMPORT, sanitizeId(fileName)),
                name = name.ifBlank { fileName },
                fileName = fileName,
                sizeBytes = bytes.size.toLong(),
                source = CcItem.SOURCE_IMPORT
            )
            return PackageImportResult(item = item, entryNames = entryNames)
        } finally {
            zip.close()
        }
    }

    fun looksLikeZip(bytes: ByteArray): Boolean {
        return bytes.size >= 4 && bytes[0] == 'P'.code.toByte() && bytes[1] == 'K'.code.toByte() &&
            bytes[2] == 3.toByte() && bytes[3] == 4.toByte()
    }
}

/** Imports Sims 4 ".ts4script" files (plain text Kotlin scripts). */
object Ts4ScriptImporter {

    fun parse(fileName: String, text: String): CcItem? {
        if (!fileName.endsWith(".ts4script", ignoreCase = true) || text.isBlank()) return null
        val name = fileName.substringBefore(".ts4script")
        val metadata = parseMetadata(text)
        return CcItem(
            id = CcItem.stableId(CcItem.SOURCE_IMPORT, sanitizeId(fileName)),
            name = name.ifBlank { fileName },
            description = metadata["description"],
            fileName = fileName,
            source = CcItem.SOURCE_IMPORT
        )
    }

    private fun parseMetadata(text: String): Map<String, String> {
        val result = mutableMapOf<String, String>()
        for (line in text.lineSequence()) {
            val trimmed = line.trim()
            if (!trimmed.startsWith("//")) continue
            val content = trimmed.removePrefix("//").trim()
            val idx = content.indexOf(':')
            if (idx > 0) {
                val key = content.substring(0, idx).trim().lowercase()
                val value = content.substring(idx + 1).trim()
                if (key in listOf("name", "description", "category", "author")) {
                    result[key] = value
                }
            }
        }
        return result
    }
}

/** Sanitizes a file name so it can be used inside a stable identifier. */
fun sanitizeId(fileName: String): String {
    return fileName.replace(Regex("[^A-Za-z0-9._-]"), "_")
}
