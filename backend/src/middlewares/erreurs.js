export function gererErreurs(err, _req, res, _next) {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  const message = status >= 500 ? 'Erreur interne du serveur.' : err.type === 'entity.parse.failed' ? 'Requête illisible.' : err.message;
  res.status(status).json({ message, regle: err.regle ?? null });
}
