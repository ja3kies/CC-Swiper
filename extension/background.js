const HOST = "com.janic.cc_swiper";
const TSR_PAGE = /^https?:\/\/(?:www\.)?thesimsresource\.com\//i;
const ASSOC_PREFIX = "cc-swiper-download-";
const PENDING_PREFIX = "cc-swiper-pending-item-";
const startingItems = new Set();

function isValidItemId(value) {
  return Number.isInteger(value) && value > 0;
}

function isValidDownloadUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

async function sendToDesktop(payload) {
  try {
    const response = await chrome.runtime.sendNativeMessage(HOST, payload);
    return response?.ok ? response : { ok: false, error: response?.error || "CC-Swiper n'a pas répondu." };
  } catch (error) {
    return { ok: false, error: "CC-Swiper Desktop n'est pas connecté. Vérifie l'installation du connecteur natif." };
  }
}

async function registerContextMenu() {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: "cc-swiper-save-tsr",
    title: "Enregistrer dans CC-Swiper",
    contexts: ["page", "link"],
    documentUrlPatterns: [
      "https://www.thesimsresource.com/*",
      "https://thesimsresource.com/*"
    ]
  }, () => void chrome.runtime.lastError);
}

chrome.runtime.onInstalled.addListener(() => {
  void registerContextMenu();
  void retryPendingAssociations();
});

chrome.runtime.onStartup.addListener(() => {
  void retryPendingAssociations();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.linkUrl || tab?.url || "";
  if (!TSR_PAGE.test(url)) return;
  const result = await sendToDesktop({ type: "add_tsr_item", url });
  if (tab?.id) chrome.tabs.sendMessage(tab.id, { type: "cc-swiper-result", result }).catch(() => {});
});

/**
 * Copy a completed download into CC-Swiper and remove the local association only
 * when the native host confirms the copy. On failure the association is kept so a
 * later retry (service-worker restart, browser restart) can complete it.
 */
async function associateCompletedDownload(downloadId) {
  const assocKey = ASSOC_PREFIX + downloadId;
  const [download] = await chrome.downloads.search({ id: downloadId });
  const saved = await chrome.storage.local.get(assocKey);
  if (!download) {
    const itemId = saved[assocKey];
    await chrome.storage.local.remove(assocKey);
    if (isValidItemId(itemId)) await chrome.storage.local.remove(PENDING_PREFIX + itemId);
    return false;
  }
  let itemId = saved[assocKey];
  if (!isValidItemId(itemId)) {
    // Redirects may replace the original TSR URL with a CDN URL. Prefer the
    // saved association; only infer an ID from trusted TSR page URLs.
    const sources = [download.url, download.finalUrl, download.referrer].filter(Boolean);
    let match = null;
    for (const source of sources) {
      try {
        const url = new URL(source);
        if (!["thesimsresource.com", "www.thesimsresource.com"].includes(url.hostname.toLowerCase())) continue;
        match = url.pathname.match(/\\/(?:id|itemId)\\/(\\d+)/i) ||
          url.pathname.match(/\\/downloads\\/(?:details\\/)?id\\/(\\d+)/i) ||
          url.pathname.match(/\\/downloads\\/(\\d+)(?:\\/|$)/i);
        if (match) break;
      } catch { /* Ignore malformed download metadata. */ }
    }
    itemId = match ? Number(match[1]) : null;
  }
  if (!isValidItemId(itemId)) {
    console.warn("CC-Swiper: impossible d'associer le téléchargement à un item TSR", downloadId);
    await chrome.storage.local.remove(assocKey);
    return false;
  }
  if (download.state !== "complete") return false;

  const result = await sendToDesktop({
    type: "download_completed",
    itemId,
    filePath: download.filename
  });
  if (!result.ok) {
    console.error("CC-Swiper: copie locale non confirmée ; association conservée pour reprise.", result.error);
    return false;
  }
  await chrome.storage.local.remove([assocKey, PENDING_PREFIX + itemId]);
  return true;
}

async function handleInterruptedDownload(downloadId) {
  const [download] = await chrome.downloads.search({ id: downloadId });
  // Keep the association: Chrome can resume an interrupted download. When it
  // reaches "complete", onChanged will retry the desktop hand-off.
  console.warn(
    "CC-Swiper: téléchargement TSR interrompu",
    downloadId,
    download?.canResume ? "(reprise possible)" : "(reprise non confirmée)"
  );
}

async function startTsrDownload(itemId, downloadUrl) {
  const pendingKey = PENDING_PREFIX + itemId;
  if (startingItems.has(itemId)) {
    return { ok: false, error: "Un téléchargement est déjà en cours pour cette création." };
  }
  startingItems.add(itemId);
  try {
    const existing = await chrome.storage.local.get(pendingKey);
    const previousId = existing[pendingKey];
    if (Number.isInteger(previousId)) {
      const [prior] = await chrome.downloads.search({ id: previousId });
      if (prior && (prior.state === "in_progress" || (prior.state === "interrupted" && prior.canResume))) {
        return {
          ok: false,
          error: prior.state === "interrupted"
            ? "Le téléchargement précédent peut être repris depuis le gestionnaire de téléchargements du navigateur."
            : "Un téléchargement est déjà en cours pour cette création."
        };
      }
      if (prior?.state === "complete") {
        const copied = await associateCompletedDownload(previousId);
        if (!copied) {
          return { ok: false, error: "Le téléchargement précédent est terminé mais son import dans CC-Swiper n'est pas confirmé. Réessaie avant d'en lancer un autre." };
        }
      } else {
        await chrome.storage.local.remove([pendingKey, ASSOC_PREFIX + previousId]);
      }
    }
    const downloadId = await chrome.downloads.download({ url: downloadUrl, saveAs: false });
    // Persist the association immediately after Chrome returns the ID, then
    // reconcile once. This closes the race where a tiny/fast file completes
    // before the service worker has stored its item association.
    await chrome.storage.local.set({
      [ASSOC_PREFIX + downloadId]: itemId,
      [pendingKey]: downloadId
    });
    const [download] = await chrome.downloads.search({ id: downloadId });
    if (download?.state === "complete") {
      await associateCompletedDownload(downloadId);
    }
    return { ok: true, downloadId };
  } finally {
    startingItems.delete(itemId);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "cc-swiper-start-download") {
    if (!isValidItemId(message.itemId) || !isValidDownloadUrl(message.downloadUrl)) {
      sendResponse({ ok: false, error: "Requête de téléchargement invalide." });
      return;
    }
    startTsrDownload(message.itemId, message.downloadUrl)
      .then(sendResponse)
      .catch(error => sendResponse({ ok: false, error: String(error) }));
    return true;
  }
  if (message?.type === "cc-swiper-add-tsr" && typeof message.url === "string" && TSR_PAGE.test(message.url)) {
    sendToDesktop({
      type: "add_tsr_item",
      url: message.url,
      title: typeof message.title === "string" ? message.title : null,
      creator: typeof message.creator === "string" ? message.creator : null,
      thumbnail: typeof message.thumbnail === "string" ? message.thumbnail : null,
      category: typeof message.category === "string" ? message.category : null
    }).then(sendResponse);
    return true;
  }
  sendResponse({ ok: false, error: "Type de message inconnu." });
});

chrome.downloads.onChanged.addListener(delta => {
  const state = delta.state?.current;
  if (state === "interrupted") {
    void handleInterruptedDownload(delta.id);
  } else if (state === "complete") {
    void associateCompletedDownload(delta.id).catch(error => {
      console.warn("CC-Swiper could not associate the completed download:", error);
    });
  }
});

async function retryPendingAssociations() {
  try {
    const all = await chrome.storage.local.get(null);
    for (const key of Object.keys(all)) {
      if (!key.startsWith(ASSOC_PREFIX)) continue;
      const downloadId = Number(key.slice(ASSOC_PREFIX.length));
      if (!Number.isInteger(downloadId)) continue;
      try {
        await associateCompletedDownload(downloadId);
      } catch (error) {
        console.warn("CC-Swiper retry failed for download", downloadId, error);
      }
    }
  } catch (error) {
    console.warn("CC-Swiper: reprise des associations impossible", error);
  }
}
