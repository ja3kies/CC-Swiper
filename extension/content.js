(() => {
  const clean = value => (value || "").trim();
  const canonical = document.querySelector('link[rel="canonical"]')?.href || location.href;
  const title = clean(document.querySelector('meta[property="og:title"]')?.content || document.title);
  const thumbnail = clean(document.querySelector('meta[property="og:image"]')?.content);
  const creator = clean(document.querySelector('[class*="creator"] a, [class*="author"] a')?.textContent);
  const category = clean(document.querySelector('meta[property="article:section"]')?.content);
  const pendingCaptures = new Set();
  let downloadInProgress = false;

  function isTsrUrl(value) {
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) &&
        /(^|\.)thesimsresource\.com$/i.test(url.hostname) &&
        (url.hostname.toLowerCase() === "thesimsresource.com" || url.hostname.toLowerCase() === "www.thesimsresource.com") &&
        !url.username && !url.password &&
        /\/(?:id|itemId)\/\d+|\/downloads\/(?:details\/)?id\/\d+|\/downloads\/\d+/i.test(url.pathname);
    } catch { return false; }
  }

  function itemId(value) {
    try {
      const path = new URL(value).pathname;
      return path.match(/\/(?:id|itemId)\/(\d+)/i)?.[1] ||
        path.match(/\/downloads\/(?:details\/)?id\/(\d+)/i)?.[1] ||
        path.match(/\/downloads\/(\d+)(?:\/|$)/i)?.[1] || null;
    } catch { return null; }
  }

  function extractTsrUrls(value) {
    const found = new Set();
    const matches = String(value || "").match(/https?:\/\/[^\s<>"']+/gi) || [];
    for (let candidate of matches) {
      candidate = candidate.replace(/[),.;!?\]}»”’]+$/g, "");
      try {
        const url = new URL(candidate);
        if (!/^https?:$/.test(url.protocol) || !/(^|\.)thesimsresource\.com$/i.test(url.hostname)) continue;
        if (isTsrUrl(url.href)) found.add(url.href);
      } catch { /* Ignore malformed clipboard fragments. */ }
    }
    return [...found];
  }

  async function send(url) {
    if (!isTsrUrl(url)) return { ok: false, error: "URL TSR invalide." };
    const sameItem = itemId(url) && itemId(url) === itemId(canonical);
    try {
      const result = await chrome.runtime.sendMessage({
        type: "cc-swiper-add-tsr",
        url,
        title: sameItem ? title : null,
        creator: sameItem ? (creator || null) : null,
        thumbnail: sameItem ? (thumbnail || null) : null,
        category: sameItem ? (category || null) : null
      });
      if (!result?.ok) throw new Error(result?.error || "CC-Swiper n'a pas confirmé l'enregistrement.");
      return result;
    } catch (error) {
      showToast(error.message || "Impossible de joindre CC-Swiper.");
      return { ok: false, error: error.message || String(error) };
    }
  }

  async function captureClipboard(event) {
    const plain = event.clipboardData?.getData("text/plain") || window.getSelection()?.toString() || "";
    const html = event.clipboardData?.getData("text/html") || "";
    const urls = new Set(extractTsrUrls(plain));
    if (html) {
      const doc = new DOMParser().parseFromString(html, "text/html");
      doc.querySelectorAll("a[href]").forEach(anchor => {
        extractTsrUrls(anchor.href).forEach(url => urls.add(url));
      });
    }
    for (const url of urls) {
      if (pendingCaptures.has(url)) continue;
      pendingCaptures.add(url);
      const result = await send(url);
      pendingCaptures.delete(url);
      if (result.ok) showToast("Création ajoutée à CC-Swiper.");
    }
  }

  async function downloadCurrentItem() {
    if (downloadInProgress) throw new Error("Un téléchargement est déjà en cours pour cette création.");
    downloadInProgress = true;
    try {
    const id = itemId(canonical);
    if (!id) throw new Error("Cette page ne contient pas d'identifiant de création TSR.");
    const saved = await send(canonical);
    if (!saved.ok) throw new Error(saved.error || "La création n'a pas pu être enregistrée dans CC-Swiper.");

    const init = new URL("/ajax.php", location.origin);
    init.search = new URLSearchParams({ c: "downloads", a: "initDownload", itemid: id, format: "zip" });
    const first = await fetch(init, { credentials: "include", headers: { "Accept": "application/json" } });
    if (!first.ok) throw new Error("TSR a refusé l'initialisation du téléchargement (HTTP " + first.status + ").");
    const ticketData = await first.json().catch(() => ({}));
    if (typeof ticketData.ticket !== "string" || !ticketData.ticket) throw new Error("TSR n'a pas fourni de ticket. Termine d'abord toute vérification ou connexion demandée sur le site.");
    showToast("TSR prépare le téléchargement…");
    // Preserve TSR's standard free-user waiting interval; never skip it.
    await new Promise(resolve => setTimeout(resolve, 15000));
    const downloadRequest = new URL("/ajax.php", location.origin);
    downloadRequest.search = new URLSearchParams({
      c: "downloads", a: "getdownloadurl", ajax: "1",
      itemid: id, mid: "0", lk: "0", ticket: ticketData.ticket
    });
    const second = await fetch(downloadRequest, { credentials: "include", headers: { "Accept": "application/json" } });
    if (!second.ok) throw new Error("TSR a refusé le téléchargement (HTTP " + second.status + ").");
    const result = await second.json().catch(() => ({}));
    if (result.error) throw new Error("TSR : " + result.error + ". Vérifie tes droits d'accès ou termine le parcours officiel du site.");
    if (!result.url || !/^https:\/\//i.test(result.url)) throw new Error("TSR n'a pas retourné de lien de téléchargement valide.");
    const started = await chrome.runtime.sendMessage({ type: "cc-swiper-start-download", itemId: Number(id), downloadUrl: result.url });
    if (!started?.ok) throw new Error(started?.error || "Le navigateur n'a pas pu démarrer le téléchargement.");
    showToast("Téléchargement lancé dans le navigateur.");
    } finally {
      downloadInProgress = false;
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "cc-swiper-save-current") {
      if (!isTsrUrl(canonical)) sendResponse({ ok: false, error: "Page TSR invalide." });
      else send(canonical).then(sendResponse);
      return true;
    }
    if (message?.type === "cc-swiper-download-current") {
      downloadCurrentItem().then(() => sendResponse({ ok: true })).catch(error => {
        showToast(error.message || String(error));
        sendResponse({ ok: false, error: error.message || String(error) });
      });
      return true;
    }
  });

  // Capture URLs copied from page text, selected links and rich-text hyperlinks.
  document.addEventListener("copy", event => { void captureClipboard(event); }, true);

  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "cc-swiper-result" && message.result?.ok) {
      showToast("Ajouté à CC-Swiper");
    } else if (message?.type === "cc-swiper-result" && message.result?.error) {
      showToast(message.result.error);
    }
  });

  if (new URLSearchParams(location.search).get("cc-swiper-download") === "1") {
    // This marker is only added by the user's explicit download action inside CC-Swiper.
    setTimeout(() => {
      downloadCurrentItem().catch(error => showToast(error.message || String(error)));
    }, 500);
  }

  function showToast(text) {
    const old = document.getElementById("cc-swiper-toast");
    old?.remove();
    const node = document.createElement("div");
    node.id = "cc-swiper-toast";
    node.textContent = text;
    Object.assign(node.style, {
      position: "fixed", zIndex: "2147483647", right: "20px", bottom: "20px",
      padding: "12px 16px", borderRadius: "12px", background: "#18231d",
      color: "#fff", font: "600 13px system-ui", boxShadow: "0 8px 30px #0003"
    });
    document.documentElement.append(node);
    setTimeout(() => node.remove(), 2800);
  }
})();