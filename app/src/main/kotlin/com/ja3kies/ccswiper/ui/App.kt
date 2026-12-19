package com.klyro.ccmanager.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.ui.basket.BasketScreen
import com.klyro.ccmanager.ui.discover.DiscoverScreen
import com.klyro.ccmanager.ui.favorites.FavoritesScreen
import com.klyro.ccmanager.ui.item.CcDetailScreen
import com.klyro.ccmanager.ui.settings.SettingsScreen

@Composable
fun App(viewModel: AppViewModel) {
    val state = viewModel.state.collectAsState().value
    if (state.selectedItem != null) {
        val item: CcItem = state.selectedItem
        val current = state.items.firstOrNull { it.id == item.id } ?: item
        val decision = state.decisions[current.id]
        CcDetailScreen(
            item = current,
            decision = decision,
            onClose = viewModel::closeDetail,
            onLike = { viewModel.onSwipe(current.id, true) },
            onDislike = { viewModel.onSwipe(current.id, false) },
            onToggleFavorite = { viewModel.toggleFavorite(current.id) },
            onToggleBasket = { viewModel.toggleBasket(current.id) }
        )
        return
    }
    Column(modifier = Modifier.fillMaxSize()) {
        when (state.tab) {
            Tab.DISCOVER -> DiscoverScreen(viewModel)
            Tab.BASKET -> BasketScreen(viewModel)
            Tab.FAVORITES -> FavoritesScreen(viewModel)
            Tab.SETTINGS -> SettingsScreen(viewModel)
        }
        BottomBar(selected = state.tab, onSelect = viewModel::selectTab)
    }
}

@Composable
private fun BottomBar(selected: Tab, onSelect: (Tab) -> Unit) {
    Row(
        modifier = Modifier.fillMaxSize(),
        horizontalArrangement = androidx.compose.foundation.layout.Arrangement.SpaceEvenly
    ) {
        Tab.values().forEach { tab ->
            TextButton(
                onClick = { onSelect(tab) },
                modifier = Modifier.align(Alignment.CenterVertically)
            ) {
                Text(text = when (tab) {
                    Tab.DISCOVER -> "Découvrir"
                    Tab.BASKET -> "Panier"
                    Tab.FAVORITES -> "Favoris"
                    Tab.SETTINGS -> "Réglages"
                })
            }
        }
    }
}
