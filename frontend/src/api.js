const CLE = 'tutorat.jeton';
export const jeton = {
  lire: () => localStorage.getItem(CLE),
  ecrire: (j) => (j ? localStorage.setItem(CLE, j) : localStorage.removeItem(CLE)),
};

/** Appelle l'API REST ; en cas d'échec, lève une erreur avec le message du serveur. */
export async function api(methode, url, corps) {
  const j = jeton.lire();
  let r;
  try {
    r = await fetch(`/api${url}`, {
      method: methode,
      headers: { 'Content-Type': 'application/json', ...(j && { Authorization: `Bearer ${j}` }) },
      body: corps === undefined ? undefined : JSON.stringify(corps),
    });
  } catch {
    throw new Error('Le serveur ne répond pas. Vérifiez qu’il est démarré.');
  }
  const donnees = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && j) window.dispatchEvent(new Event('session-expiree'));
    throw Object.assign(new Error(donnees.message ?? 'Une erreur est survenue.'), { status: r.status, regle: donnees.regle });
  }
  return donnees;
}
