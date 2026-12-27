export class ConnectorError extends Error {
  constructor(message, kind) { super(message); this.kind = kind; }
}
export async function request(service, url, options = {}) {
  let res;
  try {
    res = await fetch(url, { ...options, referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
  } catch {
    throw new ConnectorError(navigator.onLine === false
      ? 'Tu es hors ligne.'
      : `Impossible de joindre ${service}. Le service est indisponible, ou il refuse les appels directs depuis un navigateur (CORS).`, 'network');
  }
  if (res.status === 401 || res.status === 403) throw new ConnectorError(`${service} a refusé la clé ou le jeton. Vérifie-le dans Connexions.`, 'auth');
  if (res.status === 429) throw new ConnectorError(`${service} demande une pause (limite de requêtes). Réessaie dans une minute.`, 'rate');
  if (!res.ok) throw new ConnectorError(`${service} a répondu ${res.status}.`, 'server');
  try { return await res.json(); }
  catch { throw new ConnectorError(`Réponse illisible de ${service}.`, 'server'); }
}
