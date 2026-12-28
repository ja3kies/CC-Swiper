const status = document.getElementById("status");
async function activeTsrTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab?.url || !/^https:\/\/(?:www\.)?thesimsresource\.com\//i.test(tab.url)) {
    status.textContent = "Ouvre d'abord une page de création TSR.";
    return null;
  }
  return tab;
}
document.getElementById("send").addEventListener("click", async () => {
  status.textContent = "Envoi en cours…";
  const tab = await activeTsrTab();
  if (!tab) return;
  try {
    const result = await chrome.runtime.sendNativeMessage("com.janic.cc_swiper", {
      type: "add_tsr_item", url: tab.url, title: tab.title || null
    });
    status.textContent = result?.ok ? "Ajouté à ta bibliothèque CC-Swiper." : (result?.error || "Échec de l'envoi.");
  } catch {
    status.textContent = "CC-Swiper Desktop n'est pas connecté. Installe le connecteur natif.";
  }
});
document.getElementById("download").addEventListener("click", async () => {
  status.textContent = "Préparation du téléchargement…";
  const tab = await activeTsrTab();
  if (!tab) return;
  try {
    const result = await chrome.tabs.sendMessage(tab.id, { type: "cc-swiper-download-current" });
    status.textContent = result?.ok ? "Téléchargement lancé." : (result?.error || "Le téléchargement n'a pas démarré.");
  } catch {
    status.textContent = "Recharge la page TSR puis réessaie.";
  }
});
