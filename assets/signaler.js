// Remplit le lien GitHub avec la fiche signalée. Aucune donnée n’est envoyée par cette page.
(() => {
  const p = new URLSearchParams(location.search);
  const item = (p.get('item') || '').slice(0, 80);
  const title = (p.get('title') || '').slice(0, 200);
  const types = { dead: 'Lien mort', creator: 'Mauvais créateur', rights: 'Demande de retrait', other: 'Autre' };
  const kind = types[p.get('type')] || '';
  const lines = [
    'Bonjour,',
    '',
    `Ce que je signale : ${kind || 'à préciser'}`,
    title ? `Fiche : ${title}` : '',
    item ? `Identifiant de la fiche : ${item}` : '',
    p.get('url') ? `Adresse concernée : ${String(p.get('url')).slice(0, 500)}` : '',
    '',
    'Détails : ',
  ].filter((line) => line !== '');
  const issue = 'https://github.com/ja3kies/CC-Swiper/issues/new?title='
    + encodeURIComponent(`[Signalement] ${kind || title || 'Fiche'}`)
    + '&body=' + encodeURIComponent(lines.join('\n'));
  const link = document.getElementById('issueLink');
  if (link) link.href = issue;
  const info = document.getElementById('reportInfo');
  if (info && (title || item)) {
    info.hidden = false;
    info.textContent = title ? `Fiche signalée : ${title}` : `Fiche signalée : ${item}`;
  }
})();
