const status = document.getElementById("status");
document.getElementById("send").addEventListener("click", async () => {
  status.textContent = "Envoi en cours…";
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url || !/^https:\/\/(?:www\.)?thesimsresource\.com\//i.test(tab.url)) {
    status.textContent = "Ouvre d'abord une page de création TSR.";
    return;
  }
  try {
    const result = await chrome.runtime.sendNativeMessage("com.janic.cc_swiper", {
      type: "add_tsr_item", url: tab.url, title: tab.title || null
    });
    status.textContent = result?.ok ? "Ajouté à ta bibliothèque CC-Swiper." : (result?.error || "Échec de l'envoi.");
  } catch {
    status.textContent = "CC-Swiper Desktop n'est pas connecté. Installe le connecteur natif.";
  }
});
