package com.klyro.ccmanager.ui.item

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.klyro.ccmanager.domain.model.CcDecision
import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus

@Composable
fun CcDetailScreen(
    item: CcItem,
    decision: CcDecision?,
    onClose: () -> Unit,
    onLike: () -> Unit,
    onDislike: () -> Unit,
    onToggleFavorite: () -> Unit,
    onToggleBasket: () -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        item {
            Text(text = item.name, style = MaterialTheme.typography.headlineSmall)
        }
        item {
            if (item.creator != null) Text(text = item.creator)
        }
        item {
            if (item.category != null) Text(text = item.category)
        }
        item {
            when (item.installStatus) {
                InstallStatus.INSTALLED -> Text(text = "Installé")
                InstallStatus.NOT_INSTALLED -> Text(text = "Non installé")
                InstallStatus.UNKNOWN -> Text(text = "Statut inconnu")
            }
        }
        item {
            if (item.description != null) Text(text = item.description)
        }
        item {
            if (item.version != null) Text(text = "Version : ${item.version}")
        }
        item {
            if (item.sizeBytes != null) Text(text = "Taille : ${item.sizeBytes} octets")
        }
        item {
            item.imageUrls.forEach { url ->
                AsyncImage(
                    model = url,
                    contentDescription = url,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = onLike) { Text("J'aime") }
                Button(onClick = onDislike) { Text("Je n'aime pas") }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = onToggleFavorite) { Text(if (decision?.favorite == true) "Retirer du favori" else "Ajouter au favori") }
                Button(onClick = onToggleBasket) { Text(if (decision?.inBasket == true) "Retirer du panier" else "Ajouter au panier") }
            }
        }
        item {
            TextButton(onClick = onClose) { Text("Fermer") }
        }
    }
}
