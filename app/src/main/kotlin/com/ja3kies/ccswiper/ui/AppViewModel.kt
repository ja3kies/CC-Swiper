package com.klyro.ccmanager.ui

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.klyro.ccmanager.data.local.CcDatabase
import com.klyro.ccmanager.data.local.CcRepositoryImpl
import com.klyro.ccmanager.data.import.PackageImporter
import com.klyro.ccmanager.data.import.Ts4ScriptImporter
import com.klyro.ccmanager.data.modmanager.ModManagerClient
import com.klyro.ccmanager.data.prefs.AppSettings
import com.klyro.ccmanager.domain.model.CcDecision
import com.klyro.ccmanager.domain.model.CcDecisionUpdater
import com.klyro.ccmanager.domain.model.CcItem
import com.klyro.ccmanager.domain.repository.CcRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class Tab { DISCOVER, BASKET, FAVORITES, SETTINGS }

enum class InstallFilter { ALL, INSTALLED, NOT_INSTALLED, UNKNOWN }

data class AppUiState(
    val tab: Tab = Tab.DISCOVER,
    val items: List<CcItem> = emptyList(),
    val decisions: Map<String, CcDecision> = emptyMap(),
    val searchQuery: String = "",
    val selectedCategory: String? = null,
    val installFilter: InstallFilter = InstallFilter.ALL,
    val loading: Boolean = false,
    val offline: Boolean = false,
    val syncMessage: String? = null,
    val settings: AppSettings = AppSettings(),
    val modManagerReachable: Boolean? = null,
    val modManagerMessage: String? = null,
    val selectedItem: CcItem? = null
)

class AppViewModel(private val context: Context) : ViewModel() {

    private val database = CcDatabase.getInstance(context)
    private val repository: CcRepository = CcRepositoryImpl(database.ccDao())

    private val _state = MutableStateFlow(AppUiState())
    val state: StateFlow<AppUiState> = _state.asStateFlow()

    init {
        refreshOfflineFlag()
        observeCatalog()
        observeDecisions()
    }

    private fun observeCatalog() {
        viewModelScope.launch {
            repository.observeCatalog().collect { items ->
                _state.update { it.copy(items = items) }
            }
        }
    }

    private fun observeDecisions() {
        viewModelScope.launch {
            repository.observeDecisions().collect { decisions ->
                _state.update { it.copy(decisions = decisions) }
            }
        }
    }

    private fun isOnline(): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return true
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun refreshOfflineFlag() {
        val offline = !isOnline()
        _state.update { if (offline != it.offline) it.copy(offline = offline) else it }
    }

    // --- navigation and filters ---

    fun openDetail(item: CcItem) {
        _state.update { it.copy(selectedItem = item) }
    }

    fun closeDetail() {
        _state.update { it.copy(selectedItem = null) }
    }

    fun selectTab(tab: Tab) {
        _state.update { it.copy(tab = tab) }
    }

    fun setSearchQuery(query: String) {
        _state.update { it.copy(searchQuery = query) }
    }

    fun setSelectedCategory(category: String?) {
        _state.update { it.copy(selectedCategory = category) }
    }

    fun setInstallFilter(filter: InstallFilter) {
        _state.update { it.copy(installFilter = filter) }
    }

    // --- user decisions ---

    fun onSwipe(id: String, isLike: Boolean) {
        viewModelScope.launch {
            val current = repository.decisionFor(id) ?: CcDecision()
            if (isLike) {
                repository.updateDecision(id, like = true, dislike = null, favorite = null, inBasket = null)
            } else {
                repository.updateDecision(id, like = null, dislike = true, favorite = null, inBasket = null)
            }
        }
    }

    fun toggleFavorite(id: String) {
        viewModelScope.launch {
            val current = repository.decisionFor(id) ?: CcDecision()
            val newFavorite = !current.favorite
            repository.updateDecision(id, null, null, newFavorite, null)
        }
    }

    fun toggleBasket(id: String) {
        viewModelScope.launch {
            val current = repository.decisionFor(id) ?: CcDecision()
            val newInBasket = !current.inBasket
            repository.updateDecision(id, null, null, null, newInBasket)
        }
    }

    // --- imports ---

    fun importFiles(uris: List<Uri>) {
        viewModelScope.launch {
            for (uri in uris) {
                val stream = context.contentResolver.openInputStream(uri) ?: continue
                val bytes = stream.use { it.readBytes() }
                val fileName = uri.lastPathSegment ?: "file"
                if (fileName.endsWith(".package", ignoreCase = true)) {
                    PackageImporter.parse(fileName, bytes)?.let { result ->
                        result.item?.let { repository.upsert(it) }
                    }
                } else {
                    Ts4ScriptImporter.parse(fileName, String(bytes)).let { item ->
                        if (item != null) repository.upsert(item)
                    }
                }
            }
        }
    }

    // --- settings ---


    fun testModManagerConnection() {
        viewModelScope.launch {
            val client = ModManagerClient.create(null, null)
            if (client == null) {
                _state.update {
                    it.copy(
                        modManagerReachable = false,
                        modManagerMessage = "Mod Manager non configuré (hôte/port manquants)"
                    )
                }
                return@launch
            }
            val reachable = client.isReachable()
            _state.update {
                it.copy(
                    modManagerReachable = reachable,
                    modManagerMessage = if (reachable) "Connexion au Mod Manager OK" else "Connexion au Mod Manager impossible"
                )
            }
        }
    }

    fun resetData() {
        viewModelScope.launch {
            try {
                database.clearAllTables()
                _state.update {
                    it.copy(items = emptyList(), decisions = emptyMap(), syncMessage = "Données effacées")
                }
            } catch (e: Exception) {
                _state.update { it.copy(syncMessage = "Effacement impossible") }
            }
        }
    }
}
