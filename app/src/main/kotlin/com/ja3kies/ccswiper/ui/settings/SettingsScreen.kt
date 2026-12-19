package com.klyro.ccmanager.ui.settings

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.klyro.ccmanager.ui.AppViewModel

@Composable
fun SettingsScreen(viewModel: AppViewModel) {
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) viewModel.importFiles(listOf(uri))
    }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Button(onClick = { importLauncher.launch(arrayOf("*/*")) }) { Text("Sélectionner des fichiers .package / .ts4script") }
        Text("Gestion des données")
        Button(onClick = viewModel::resetData) { Text("Effacer les données") }
    }
}
