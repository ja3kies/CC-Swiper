package com.klyro.ccmanager.ui.discover

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.klyro.ccmanager.ui.AppUiState
import com.klyro.ccmanager.ui.AppViewModel
import com.klyro.ccmanager.ui.InstallFilter
import com.klyro.ccmanager.ui.components.EmptyState
import com.klyro.ccmanager.ui.components.OfflineBanner
import com.klyro.ccmanager.ui.filterItems
import com.klyro.ccmanager.ui.gestures.swipeDetector
import com.klyro.ccmanager.ui.item.CcCard

@Composable
fun DiscoverScreen(viewModel: AppViewModel) {
    val state = viewModel.state.collectAsState().value
    val items = filterItems(state)
    val categories = state.items.mapNotNull { it.category }.distinct().sorted()

    Column(modifier = Modifier.fillMaxSize()) {
        if (state.offline) {
            OfflineBanner(modifier = Modifier.padding(8.dp))
        }
        OutlinedTextField(
            value = state.searchQuery,
            onValueChange = viewModel::setSearchQuery,
            label = { Text("Rechercher") },
            modifier = Modifier.fillMaxWidth().padding(8.dp)
        )
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            FilterChip(
                selected = state.selectedCategory == null,
                onClick = { viewModel.setSelectedCategory(null) },
                label = { Text("Tous") }
            )
            categories.forEach { category ->
                FilterChip(
                    selected = state.selectedCategory == category,
                    onClick = { viewModel.setSelectedCategory(if (state.selectedCategory == category) null else category) },
                    label = { Text(category) }
                )
            }
        }
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf(
                InstallFilter.ALL to "Tous",
                InstallFilter.INSTALLED to "Installé",
                InstallFilter.NOT_INSTALLED to "Non installé",
                InstallFilter.UNKNOWN to "Inconnu"
            ).forEach { (filter, label) ->
                FilterChip(
                    selected = state.installFilter == filter,
                    onClick = { viewModel.setInstallFilter(filter) },
                    label = { Text(label) }
                )
            }
        }
        if (items.isEmpty()) {
            EmptyState("Aucun contenu ne correspond aux filtres")
        } else {
            val topItem = items.first()
            val topDecision = state.decisions[topItem.id]
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .swipeDetector { direction -> viewModel.onSwipe(topItem.id, direction > 0) }
            ) {
                CcCard(item = topItem, decision = topDecision, onClick = { viewModel.openDetail(topItem) })
            }
            Row(
                modifier = Modifier.fillMaxWidth().padding(16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TextButton(onClick = { viewModel.onSwipe(topItem.id, true) }) { Text("J'aime") }
                TextButton(onClick = { viewModel.onSwipe(topItem.id, false) }) { Text("Je n'aime pas") }
            }
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(items) { item ->
                    val decision = state.decisions[item.id]
                    CcCard(item = item, decision = decision, onClick = { viewModel.openDetail(item) })
                }
            }
        }
    }
}
