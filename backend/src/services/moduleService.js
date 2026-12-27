// TUT-8 : gestion des modules - règle RG8
import { db } from '../models/db.js';
import { ErreurMetier, texte } from './erreurs.js';

const SELECTION = `
  SELECT m.*, (SELECT COUNT(*) FROM seances s WHERE s.module_id = m.id) AS nb_seances
  FROM modules m`;
const versJson = (m) => ({
  id: m.id, code: m.code, nom: m.nom, description: m.description, actif: !!m.actif, nbSeances: m.nb_seances,
});

export function listerModules({ inclureArchives = false } = {}) {
  return db.prepare(`${SELECTION} ${inclureArchives ? '' : 'WHERE m.actif = 1'} ORDER BY m.nom`).all().map(versJson);
}

export function trouverModule(id) {
  const m = db.prepare(`${SELECTION} WHERE m.id = ?`).get(id);
  if (!m) throw new ErreurMetier(404, 'Module introuvable.');
  return versJson(m);
}

function valider(d, id = 0) {
  const code = texte(d.code, 'Code', { max: 12 }).toUpperCase();
  const nom = texte(d.nom, 'Nom', { max: 80 });
  const description = texte(d.description ?? '', 'Description', { min: 0, max: 300 });
  if (db.prepare('SELECT 1 FROM modules WHERE code = ? AND id <> ?').get(code, id)) {
    throw new ErreurMetier(409, `Le code ${code} est déjà utilisé.`);
  }
  return [code, nom, description];
}

export function creerModule(d) {
  const r = db.prepare('INSERT INTO modules (code, nom, description) VALUES (?, ?, ?)').run(...valider(d));
  return trouverModule(Number(r.lastInsertRowid));
}

export function modifierModule(id, d) {
  trouverModule(id);
  db.prepare('UPDATE modules SET code = ?, nom = ?, description = ? WHERE id = ?').run(...valider(d, id), id);
  return trouverModule(id);
}

export function changerActivation(id, actif) {
  trouverModule(id);
  db.prepare('UPDATE modules SET actif = ? WHERE id = ?').run(actif ? 1 : 0, id);
  return trouverModule(id);
}

/** RG8 : un module lié à une séance est archivé, jamais supprimé. */
export function retirerModule(id) {
  if (trouverModule(id).nbSeances > 0) return { resultat: 'ARCHIVE', module: changerActivation(id, false) };
  db.prepare('DELETE FROM modules WHERE id = ?').run(id);
  return { resultat: 'SUPPRIME' };
}
