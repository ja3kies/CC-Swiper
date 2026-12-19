package com.klyro.ccmanager.ui

import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus
import com.klyro.ccmanager.ui.AppUiState
import com.klyro.ccmanager.ui.InstallFilter

/** Applies search query, category and install-status filters. */
fun filterItems(state: AppUiState): List<CcItem> {
    return state.items.filter { item ->
        val matchesQuery = item.name.contains(state.searchQuery, ignoreCase = true) ||
            (item.creator?.contains(state.searchQuery, ignoreCase = true) ?: false)
        val matchesCategory = state.selectedCategory?.let { category -> item.category == category } ?: true
        val matchesInstall = when (state.installFilter) {
            InstallFilter.ALL -> true
            InstallFilter.INSTALLED -> item.installStatus == InstallStatus.INSTALLED
            InstallFilter.NOT_INSTALLED -> item.installStatus == InstallStatus.NOT_INSTALLED
            InstallFilter.UNKNOWN -> item.installStatus == InstallStatus.UNKNOWN
        }
        matchesQuery && matchesCategory && matchesInstall
    }
}
