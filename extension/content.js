// Un seul bouton. Au clic, ouvre Oobega avec l’adresse, le titre et l’image de la page.
// Rien n’est téléchargé, aucune attente ni publicité n’est contournée.
const APP = 'https://ja3kies.github.io/CC-Swiper/';
const meta = (name) => document.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.content || '';

const button = document.createElement('button');
button.textContent = 'Garder dans Oobega';
button.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483647;padding:12px 18px;border:0;border-radius:999px;background:#c6f226;color:#141044;font:700 14px system-ui;cursor:pointer;box-shadow:0 6px 18px #0004';
button.addEventListener('click', (event) => {
  if (!event.isTrusted) return; // un script de la page ne peut pas cliquer à ta place
  // Sur une épingle, la page d’origine va dans la note : Oobega la reconnaît comme page du CC.
  const outside = location.hostname.includes('pinterest') ? meta('og:see_also') || meta('pinterestapp:source') : '';
  const params = new URLSearchParams({ url: location.href, title: meta('og:title') || document.title, cover: meta('og:image'), note: outside });
  window.open(`${APP}#/ajouter?${params}`, '_blank', 'noopener');
});
document.body.append(button);
