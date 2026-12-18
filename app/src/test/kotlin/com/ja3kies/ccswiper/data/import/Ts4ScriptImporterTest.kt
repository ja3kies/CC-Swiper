package com.klyro.ccmanager.data.import

import com.klyro.ccmanager.domain.model.CcItem
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class Ts4ScriptImporterTest {

    @Test
    fun `parses a ts4script file`() {
        val text = "// name: My Script\n// description: A test script"
        val item: CcItem? = Ts4ScriptImporter.parse("MyScript.ts4script", text)
        assertEquals("MyScript", item?.name)
        assertEquals("A test script", item?.description)
    }

    @Test
    fun `rejects non ts4script files`() {
        assertNull(Ts4ScriptImporter.parse("other.txt", "text"))
    }
}
