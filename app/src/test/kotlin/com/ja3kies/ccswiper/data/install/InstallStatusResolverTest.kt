package com.klyro.ccmanager.data.install

import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus
import org.junit.Assert.assertEquals
import org.junit.Test

class InstallStatusResolverTest {

    @Test
    fun `unknown stays unknown when file name is unknown`() {
        val item = CcItem(id = "local:1", name = "Mod", fileName = "Mod.package")
        assertEquals(InstallStatus.UNKNOWN, InstallStatusResolver.resolve(item, emptySet()))
    }

    @Test
    fun `installed when the file name is present`() {
        val item = CcItem(id = "local:1", name = "Mod", fileName = "Mod.package")
        assertEquals(InstallStatus.INSTALLED, InstallStatusResolver.resolve(item, setOf("Mod.package")))
    }

    @Test
    fun `explicit status wins`() {
        val item = CcItem(id = "cf:1", name = "Mod", installStatus = InstallStatus.NOT_INSTALLED)
        assertEquals(InstallStatus.NOT_INSTALLED, InstallStatusResolver.resolve(item, emptySet()))
    }
}
