package com.klyro.ccmanager.data.import

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class PackageImporterTest {

    @Test
    fun `parses a zip package file`() {
        val bytes = zipBytes()
        val result = PackageImporter.parse("MyMod.package", bytes)!!
        assertNotNull(result)
        val imported = result.item!!
        assertNotNull(imported)
        assertEquals("import", imported.source)
        assertEquals("MyMod", imported.name)
        assertEquals(1, result.entryNames.size)
    }

    @Test
    fun `returns null for a non zip file`() {
        assertNull(PackageImporter.parse("note.txt", "hello".toByteArray()))
    }

    private fun zipBytes(): ByteArray {
        val out = ByteArrayOutputStream()
        val zip = ZipOutputStream(out)
        zip.putNextEntry(ZipEntry("folder/entry.txt"))
        zip.write("content".toByteArray())
        zip.closeEntry()
        zip.close()
        return out.toByteArray()
    }
}
