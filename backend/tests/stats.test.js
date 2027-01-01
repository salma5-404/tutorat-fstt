// TUT-18 : API du tableau de bord
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { db, migrer } = await import('../src/models/db.js');
const { hacher } = await import('../src/services/authService.js');
const { app } = await import('../src/app.js');

let serveur, base;
const inserer = (sql, ...v) => Number(db.prepare(sql).run(...v).lastInsertRowid);
const utilisateur = (email, role) => inserer(
  "INSERT INTO utilisateurs (nom, prenom, email, role, mot_de_passe_hash) VALUES ('A', 'A', ?, ?, ?)",
  email, role, hacher('motdepasse'));

async function lire(email) {
  const login = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, motDePasse: 'motdepasse' }),
  });
  const { jeton } = await login.json();
  const r = await fetch(`${base}/admin/stats`, { headers: { authorization: `Bearer ${jeton}` } });
  return { code: r.status, donnees: await r.json() };
}

before(async () => {
  migrer();
  utilisateur('admin@test.ma', 'ADMIN');
  const tuteur = utilisateur('tuteur@test.ma', 'TUTEUR');
  const etudiant = utilisateur('etudiant@test.ma', 'ETUDIANT');
  const module = inserer("INSERT INTO modules (code, nom) VALUES ('M', 'Maths')");
  const seance = inserer(`INSERT INTO seances (titre, module_id, tuteur_id, mode, salle, date_debut, date_fin, places_max)
    VALUES ('Séance', ?, ?, 'PRESENTIEL', 'B05', '2030-01-01T10:00', '2030-01-01T12:00', 5)`, module, tuteur);
  inserer("INSERT INTO inscriptions (etudiant_id, seance_id, date_inscription) VALUES (?, ?, '2026-12-01T10:00')", etudiant, seance);
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
});
after(() => serveur.close());

test('TUT-18 : chiffres du tableau de bord', async () => {
  const { code, donnees } = await lire('admin@test.ma');
  assert.equal(code, 200);
  assert.equal(donnees.utilisateurs, 3);
  assert.equal(donnees.parStatut.PREVUE, 1);
  assert.deepEqual(donnees.modulesPopulaires.map((m) => [m.nom, m.inscriptions]), [['Maths', 1]]);
  assert.equal(donnees.moyenneAvis, null);
});

test('TUT-18 : réservé à l’administrateur', async () => {
  assert.equal((await lire('etudiant@test.ma')).code, 403);
});
