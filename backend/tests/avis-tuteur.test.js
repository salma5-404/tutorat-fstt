// TUT-16 : GET /api/tuteurs/:id/avis
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
const { db, migrer } = await import('../src/models/db.js');
const { app } = await import('../src/app.js');

let serveur, base, tuteur, sansAvis, etudiant;
const inserer = (sql, ...v) => Number(db.prepare(sql).run(...v).lastInsertRowid);
const lire = async (id) => {
  const r = await fetch(`${base}/tuteurs/${id}/avis`);
  return { status: r.status, corps: await r.json() };
};

before(async () => {
  migrer();
  const creer = (nom, role) => inserer(
    "INSERT INTO utilisateurs (nom, prenom, email, role, mot_de_passe_hash) VALUES (?, ?, ?, ?, 'x')",
    nom, nom, `${nom}@test.ma`, role);
  tuteur = creer('tuteur', 'TUTEUR');
  sansAvis = creer('nouveau', 'TUTEUR');
  etudiant = creer('etudiant', 'ETUDIANT');
  const module = inserer("INSERT INTO modules (code, nom) VALUES ('M', 'Maths')");
  for (const [note, date] of [[4, '2026-12-01T10:00'], [5, '2026-12-03T10:00'], [5, '2026-12-02T10:00']]) {
    const seance = inserer(`INSERT INTO seances (titre, module_id, tuteur_id, mode, salle, date_debut, date_fin, places_max, statut)
      VALUES ('S', ?, ?, 'PRESENTIEL', 'B05', '2026-11-01T10:00', '2026-11-01T12:00', 5, 'TERMINEE')`, module, tuteur);
    const inscription = inserer("INSERT INTO inscriptions (etudiant_id, seance_id, date_inscription) VALUES (?, ?, '2026-10-01T10:00')",
      etudiant, seance);
    inserer("INSERT INTO avis (inscription_id, note, commentaire, date_creation) VALUES (?, ?, 'Bien', ?)", inscription, note, date);
  }
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
});
after(() => serveur.close());

test('TUT-16 : moyenne arrondie et avis du plus récent au plus ancien', async () => {
  const { status, corps } = await lire(tuteur);
  assert.equal(status, 200);
  assert.equal(corps.nombre, 3);
  assert.equal(corps.moyenne, 4.7);
  assert.deepEqual(corps.avis.map((a) => a.date.slice(8, 10)), ['03', '02', '01']);
});

test('TUT-16 : un tuteur sans avis a une moyenne null', async () => {
  const { corps } = await lire(sansAvis);
  assert.equal(corps.nombre, 0);
  assert.equal(corps.moyenne, null);
});

test('TUT-16 : tuteur introuvable (404) et identifiant invalide (400)', async () => {
  assert.equal((await lire(etudiant)).status, 404);
  assert.equal((await lire(999)).status, 404);
  assert.equal((await lire('abc')).status, 400);
});
