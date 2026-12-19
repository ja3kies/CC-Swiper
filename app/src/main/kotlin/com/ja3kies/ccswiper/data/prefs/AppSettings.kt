package com.klyro.ccmanager.data.prefs

/** User settings shape. Persisted with DataStore (see AppSettingsStore). */
data class AppSettings(
    val curseforgeApiKey: String? = null,
    val modManagerHost: String? = null,
    val modManagerPort: Int? = null
)
