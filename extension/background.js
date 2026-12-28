const HOST = "com.janic.cc_swiper";
const TSR = /^https?:\/\/(?:www\.)?thesimsresource\.com\//i;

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
    documentUrlPatterns: ["https://www.thesimsresource.com/*"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.linkUrl || tab?.url || "";
  if (!TSR.test(url)) return;
  const result = await sendToDesktop({ type: "add_tsr_item", url });
  if (tab?.id) chrome.tabs.sendMessage(tab.id, { type: "cc-swiper-result", result }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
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


// Associate a completed browser download with its TSR catalogue entry.
// The browser performs the actual download through TSR's normal flow.
chrome.downloads.onChanged.addListener(async delta => {
  if (delta.state?.current !== "complete") return;
  try {
    const [download] = await chrome.downloads.search({ id: delta.id });
    if (!download) return;
    const source = [download.url, download.referrer].filter(Boolean).join(" ");
    const match = source.match(/\\/(?:id|itemId)\\/(\\d+)/i) || source.match(/\\/downloads\\/(?:details\\/)?id\\/(\\d+)/i);
    if (!match) return;
    await chrome.runtime.sendNativeMessage(HOST, {
      type: "download_completed",
      itemId: Number(match[1]),
      filePath: download.filename
    });
  } catch (error) {
    console.warn("CC-Swiper could not associate the completed download:", error);
  }
});
