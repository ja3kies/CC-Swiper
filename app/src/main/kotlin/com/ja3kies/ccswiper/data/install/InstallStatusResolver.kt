package com.klyro.ccmanager.data.install

import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus
import java.io.File

/**
 * Resolves the install status of a CC entry.
 *
 * A status is only reported when a source is confident: an explicit status
 * from the source wins; otherwise the entry is INSTALLED only if its file
 * name is known to exist locally; otherwise it stays UNKNOWN.
 */
object InstallStatusResolver {

    fun resolve(item: CcItem, existingFileNames: Collection<String>): InstallStatus {
        if (item.installStatus != InstallStatus.UNKNOWN) return item.installStatus
        val fileName = item.fileName
        return if (fileName != null && fileName in existingFileNames) InstallStatus.INSTALLED else InstallStatus.UNKNOWN
    }
}

/** Collects the file names contained in a directory tree (best effort). */
fun collectFileNames(root: File): Set<String> {
    val names = mutableSetOf<String>()
    if (!root.isDirectory) return names
    root.walkTopDown().filter { it.isFile }.forEach { names.add(it.name) }
    return names
}
