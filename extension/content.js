(() => {
  const clean = value => (value || "").trim();
  const canonical = document.querySelector('link[rel="canonical"]')?.href || location.href;
  const title = clean(document.querySelector('meta[property="og:title"]')?.content || document.title);
  const thumbnail = clean(document.querySelector('meta[property="og:image"]')?.content);
  const creator = clean(document.querySelector('[class*="creator"] a, [class*="author"] a')?.textContent);
  const category = clean(document.querySelector('meta[property="article:section"]')?.content);

  function isTsrUrl(value) {
    try {
      const url = new URL(value);
      return /(^|\.)thesimsresource\.com$/i.test(url.hostname) &&
        /\/(?:downloads\/)?(?:details\/)?(?:id|itemId)\/\d+/i.test(url.pathname);
    } catch { return false; }
  }

  function itemId(value) {
    try {
      const path = new URL(value).pathname;
      return path.match(/\/(?:id|itemId)\/(\d+)/i)?.[1] ||
        path.match(/\/downloads\/(?:details\/)?id\/(\d+)/i)?.[1] || null;
    } catch { return null; }
  }

  function send(url) {
    if (!isTsrUrl(url)) return;
    const sameItem = itemId(url) && itemId(url) === itemId(canonical);
    chrome.runtime.sendMessage({
      type: "cc-swiper-add-tsr",
      url,
      title: sameItem ? title : null,
      creator: sameItem ? (creator || null) : null,
      thumbnail: sameItem ? (thumbnail || null) : null,
      category: sameItem ? (category || null) : null
    });
  }

  // Capture URLs copied from links/content on TSR pages.
  document.addEventListener("copy", event => {
    const copied = event.clipboardData?.getData("text/plain") || window.getSelection()?.toString() || "";
    copied.split(/\s+/).forEach(send);
  }, true);

  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "cc-swiper-result" && message.result?.ok) {
      showToast("Ajouté à CC-Swiper");
    } else if (message?.type === "cc-swiper-result" && message.result?.error) {
      showToast(message.result.error);
    }
  });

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
