// Connexion SQLite et migrations versionnées (V001, V002, ...)
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '../..');
export const dossierDonnees = path.join(racine, 'data');
const chemin = process.env.DB_PATH || path.join(dossierDonnees, 'tutorat.db');
if (chemin !== ':memory:') mkdirSync(path.dirname(chemin), { recursive: true });

export const db = new DatabaseSync(chemin);
db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');

/**
 * Exécute fn dans une transaction. BEGIN IMMEDIATE prend tout de suite le verrou
 * d'écriture : deux inscriptions simultanées passent donc l'une après l'autre.
 */
export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const resultat = fn();
    db.exec('COMMIT');
    return resultat;
  } catch (erreur) {
    db.exec('ROLLBACK');
    throw erreur;
  }
}

/** Applique, dans l'ordre, les migrations qui ne l'ont pas encore été. */
export function migrer() {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, appliquee_le TEXT NOT NULL)');
  const faites = new Set(db.prepare('SELECT version FROM schema_migrations').all().map((l) => l.version));
  const dossier = path.join(racine, 'migrations');
  for (const fichier of readdirSync(dossier).filter((f) => f.endsWith('.sql')).sort()) {
    if (faites.has(fichier)) continue;
    transaction(() => {
      db.exec(readFileSync(path.join(dossier, fichier), 'utf8'));
      db.prepare('INSERT INTO schema_migrations VALUES (?, ?)').run(fichier, new Date().toISOString());
    });
  }
}

/** Date locale au format AAAA-MM-JJTHH:MM (comparable comme du texte). */
export function formatLocal(d) {
  const n = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}T${n(d.getHours())}:${n(d.getMinutes())}`;
}
export const maintenant = () => formatLocal(new Date());
