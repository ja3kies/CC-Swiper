package com.klyro.ccmanager.ui.favorites

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.klyro.ccmanager.ui.AppViewModel
import com.klyro.ccmanager.ui.components.EmptyState

@Composable
fun FavoritesScreen(viewModel: AppViewModel) {
    val state = viewModel.state.collectAsState().value
    val favoriteItems = state.items.filter { state.decisions[it.id]?.favorite == true }
    if (favoriteItems.isEmpty()) {
        EmptyState("Aucun favori")
    } else {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(favoriteItems) { item ->
                Column {
                    Text(text = item.name)
                    TextButton(onClick = { viewModel.toggleFavorite(item.id) }) { Text("Retirer du favori") }
                }
            }
        }
    }
}
