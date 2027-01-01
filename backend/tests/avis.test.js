// TUT-15 : POST /api/avis (RG6)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { db, migrer } = await import('../src/models/db.js');
const { hacher } = await import('../src/services/authService.js');
const { app } = await import('../src/app.js');

let serveur, base, terminee, prevue, annulee;
const jetons = {};
const inserer = (sql, ...v) => Number(db.prepare(sql).run(...v).lastInsertRowid);

const appeler = (chemin, corps, jeton) => fetch(`${base}${chemin}`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(jeton && { authorization: `Bearer ${jeton}` }) },
  body: JSON.stringify(corps),
});
const deposer = async (inscriptionId, qui = 'etudiant', extra = {}) =>
  (await appeler('/avis', { inscriptionId, note: 4, commentaire: 'Très clair', ...extra }, jetons[qui])).status;

before(async () => {
  migrer();
  const creer = (nom, role) => inserer(
    "INSERT INTO utilisateurs (nom, prenom, email, role, mot_de_passe_hash) VALUES ('A', 'A', ?, ?, ?)",
    `${nom}@test.ma`, role, hacher('motdepasse'));
  const tuteur = creer('tuteur', 'TUTEUR');
  const etudiant = creer('etudiant', 'ETUDIANT');
  creer('autre', 'ETUDIANT');
  const module = inserer("INSERT INTO modules (code, nom) VALUES ('M', 'M')");
  const inscrire = (statutSeance, statut = 'ACTIVE') => {
    const seance = inserer(`INSERT INTO seances (titre, module_id, tuteur_id, mode, salle, date_debut, date_fin, places_max, statut)
      VALUES ('S', ?, ?, 'PRESENTIEL', 'B05', '2026-01-01T10:00', '2026-01-01T12:00', 5, ?)`, module, tuteur, statutSeance);
    return inserer("INSERT INTO inscriptions (etudiant_id, seance_id, date_inscription, statut) VALUES (?, ?, '2025-12-01T10:00', ?)",
      etudiant, seance, statut);
  };
  terminee = inscrire('TERMINEE');
  prevue = inscrire('PREVUE');
  annulee = inscrire('TERMINEE', 'ANNULEE');

  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  for (const nom of ['etudiant', 'autre']) {
    const r = await appeler('/auth/login', { email: `${nom}@test.ma`, motDePasse: 'motdepasse' });
    jetons[nom] = (await r.json()).jeton;
  }
});
after(() => serveur.close());

test('TUT-15 : visiteur refusé (401)', async () => {
  assert.equal(await deposer(terminee, 'visiteur'), 401);
});

test('TUT-15 : note de 1 à 5 et commentaire obligatoires (400)', async () => {
  for (const extra of [{ note: 0 }, { note: 6 }, { note: 3.5 }, { note: '4' }, { commentaire: ' ' }, { commentaire: 'x'.repeat(601) }]) {
    assert.equal(await deposer(terminee, 'etudiant', extra), 400);
  }
});

test('RG6 : il faut une inscription active à soi, sur une séance terminée', async () => {
  assert.equal(await deposer(terminee, 'autre'), 403);
  assert.equal(await deposer(annulee), 403);
  assert.equal(await deposer(prevue), 400);
});

test('RG6 : un seul avis par inscription (201 puis 409)', async () => {
  assert.equal(await deposer(terminee), 201);
  assert.equal(await deposer(terminee), 409);
});
