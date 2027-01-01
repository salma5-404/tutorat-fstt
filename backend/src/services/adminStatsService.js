// TUT-18 : statistiques du tableau de bord administrateur
import { db } from '../models/db.js';

const nombre = (sql) => db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).get().n;

export function statistiques() {
  const parStatut = { PREVUE: 0, COMPLETE: 0, TERMINEE: 0, ANNULEE: 0 };
  for (const l of db.prepare('SELECT statut, COUNT(*) AS n FROM seances GROUP BY statut').all()) parStatut[l.statut] = l.n;
  // La table avis vient de TUT-15 : sans elle, la moyenne reste vide.
  const avecAvis = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'avis'").get();
  const avis = avecAvis
    ? db.prepare('SELECT COUNT(*) AS nbAvis, ROUND(AVG(note), 1) AS moyenneAvis FROM avis').get()
    : { nbAvis: 0, moyenneAvis: null };
  return {
    utilisateurs: nombre('utilisateurs'),
    seances: nombre('seances'),
    inscriptionsActives: nombre("inscriptions WHERE statut = 'ACTIVE'"),
    parStatut,
    modulesPopulaires: db.prepare(`
      SELECT m.id, m.nom, COUNT(i.id) AS inscriptions
      FROM modules m
      LEFT JOIN seances s ON s.module_id = m.id
      LEFT JOIN inscriptions i ON i.seance_id = s.id AND i.statut = 'ACTIVE'
      GROUP BY m.id ORDER BY inscriptions DESC, m.nom LIMIT 6`).all(),
    ...avis,
  };
}
