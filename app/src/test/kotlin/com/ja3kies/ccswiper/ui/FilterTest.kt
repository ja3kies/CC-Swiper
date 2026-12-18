package com.klyro.ccmanager.ui

import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus
import org.junit.Assert.assertEquals
import org.junit.Test

class FilterTest {

    private fun item(id: String, name: String, category: String?, status: InstallStatus) =
        CcItem(id = id, name = name, category = category, installStatus = status)

    @Test
    fun `filters by search query`() {
        val state = AppUiState(items = listOf(item("a", "Basement", null, InstallStatus.UNKNOWN)))
        val filtered = filterItems(state.copy(searchQuery = "bas"))
        assertEquals(1, filtered.size)
        assertEquals("Basement", filtered.first().name)
    }

    @Test
    fun `filters by category`() {
        val state = AppUiState(
            items = listOf(item("a", "A", "Building", InstallStatus.UNKNOWN))
        )
        val filtered = filterItems(state.copy(selectedCategory = "Building"))
        assertEquals(1, filtered.size)
    }

    @Test
    fun `filters by install status`() {
        val state = AppUiState(
            items = listOf(
                item("a", "A", null, InstallStatus.INSTALLED),
                item("b", "B", null, InstallStatus.NOT_INSTALLED)
            )
        )
        val filtered = filterItems(state.copy(installFilter = InstallFilter.INSTALLED))
        assertEquals(listOf("a"), filtered.map { it.id })
    }
}
