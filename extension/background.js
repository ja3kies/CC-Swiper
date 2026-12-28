const HOST = "com.janic.cc_swiper";
const TSR = /^https?:\\/\\/(?:www\\.)?thesimsresource\\.com\\//i;

async function sendToDesktop(payload) {
  try {
    const response = await chrome.runtime.sendNativeMessage(HOST, payload);
    return response?.ok ? response : { ok: false, error: response?.error || "CC-Swiper n'a pas répondu." };
  } catch (error) {
    return { ok: false, error: "CC-Swiper Desktop n'est pas connecté. Vérifie l'installation du connecteur natif." };
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "cc-swiper-save-tsr",
    title: "Enregistrer dans CC-Swiper",
    contexts: ["page", "link"],
    documentUrlPatterns: [
      "https://www.thesimsresource.com/*",
      "https://thesimsresource.com/*"
    ]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.linkUrl || tab?.url || "";
  if (!TSR.test(url)) return;
  const result = await sendToDesktop({ type: "add_tsr_item", url });
  if (tab?.id) chrome.tabs.sendMessage(tab.id, { type: "cc-swiper-result", result }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "cc-swiper-start-download" && typeof message.downloadUrl === "string") {
    chrome.downloads.download({ url: message.downloadUrl, saveAs: false }).then(async downloadId => {
      await chrome.storage.local.set({ ["cc-swiper-download-" + downloadId]: message.itemId });
      sendResponse({ ok: true, downloadId });
    }).catch(error => sendResponse({ ok: false, error: String(error) }));
    return true;
  }
  if (message?.type === "cc-swiper-add-tsr" && TSR.test(message.url || "")) {
    sendToDesktop({
      type: "add_tsr_item",
      url: message.url,
      title: message.title || null,
      creator: message.creator || null,
      thumbnail: message.thumbnail || null,
      category: message.category || null
    }).then(sendResponse);
    return true;
  }
});

// Keep the item association until the native host confirms that the file was copied.
chrome.downloads.onChanged.addListener(async delta => {
  const key = "cc-swiper-download-" + delta.id;
  if (delta.state?.current === "interrupted") {
    console.warn("CC-Swiper: téléchargement TSR interrompu", delta.id);
    return;
  }
  if (delta.state?.current !== "complete") return;

  try {
    const saved = await chrome.storage.local.get(key);
    const [download] = await chrome.downloads.search({ id: delta.id });
    if (!download) throw new Error("Téléchargement navigateur introuvable.");
    const source = [download.url, download.referrer].filter(Boolean).join(" ");
    const match = source.match(/\\/(?:id|itemId)\\/(\\d+)/i) || source.match(/\\/downloads\\/(?:details\\/)?id\\/(\\d+)/i);
    const itemId = saved[key] || (match ? Number(match[1]) : null);
    if (!itemId) {
      console.warn("CC-Swiper: impossible d'associer le téléchargement à un item TSR", delta.id);
      return;
    }

    const result = await sendToDesktop({
      type: "download_completed",
      itemId,
      filePath: download.filename
    });
    if (!result.ok) {
      console.error("CC-Swiper: copie locale non confirmée ; association conservée pour reprise.", result.error);
      return;
    }
    await chrome.storage.local.remove(key);
  } catch (error) {
    console.warn("CC-Swiper could not associate the completed download:", error);
  }
});