package com.klyro.ccmanager.domain.model

import org.junit.Assert.assertEquals
import org.junit.Test

class CcItemTest {

    @Test
    fun `stable id is source qualified`() {
        assertEquals("curseforge:12345", CcItem.stableId(CcItem.SOURCE_CURSEFORGE, "12345"))
    }

    @Test
    fun `default install status is unknown`() {
        val item = CcItem(id = "local:1", name = "Test")
        assertEquals(InstallStatus.UNKNOWN, item.installStatus)
    }
}
