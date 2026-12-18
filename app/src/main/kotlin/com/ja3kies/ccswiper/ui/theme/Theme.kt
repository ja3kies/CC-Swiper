package com.klyro.ccmanager.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val Light = lightColorScheme(
    primary = androidx.compose.ui.graphics.Color(0xFF3F51B5),
    secondary = androidx.compose.ui.graphics.Color(0xFF009688),
    background = androidx.compose.ui.graphics.Color(0xFFF5F5F5)
)

private val Dark = darkColorScheme(
    primary = androidx.compose.ui.graphics.Color(0xFF7986CB),
    secondary = androidx.compose.ui.graphics.Color(0xFF4DB6AC),
    background = androidx.compose.ui.graphics.Color(0xFF121212)
)

@Composable
fun CCTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = Light, content = content)
}

@Composable
fun CCThemeDark(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = Dark, content = content)
}
