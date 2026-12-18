package com.klyro.ccmanager.ui.item

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.klyro.ccmanager.domain.model.CcDecision
import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.model.InstallStatus

@Composable
fun CcCard(
    item: CcItem,
    decision: CcDecision?,
    modifier: Modifier = Modifier,
    onClick: () -> Unit = {}
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Text(
                text = item.name,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )
            if (item.creator != null) {
                Text(text = item.creator, style = MaterialTheme.typography.bodySmall, color = Color.Gray)
            }
            if (item.category != null) {
                Text(text = item.category, style = MaterialTheme.typography.labelMedium)
            }
            val status = item.installStatus
            when (status) {
                InstallStatus.INSTALLED -> Text("Installé", color = Color(0xFF2E7D32))
                InstallStatus.NOT_INSTALLED -> Text("Non installé", color = Color(0xFFC62828))
                InstallStatus.UNKNOWN -> Text("Statut inconnu")
            }
            if (decision?.favorite == true) Text("★ Favori")
            if (decision?.inBasket == true) Text("🧺 Panier")
            if (decision?.like == true) Text("👍 Like")
            if (decision?.dislike == true) Text("👎 Dislike")
            if (item.imageUrls.isNotEmpty()) {
                AsyncImage(
                    model = item.imageUrls.first(),
                    contentDescription = item.name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp)
                )
            }
        }
    }
}
