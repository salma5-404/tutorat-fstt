// TUT-47 : API de l'historique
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
  const r = await fetch(`${base}/inscriptions/me`, { headers: { authorization: `Bearer ${jeton}` } });
  return r.json();
}

before(async () => {
  migrer();
  const tuteur = utilisateur('tuteur@test.ma', 'TUTEUR');
  const etudiant = utilisateur('etudiant@test.ma', 'ETUDIANT');
  utilisateur('autre@test.ma', 'ETUDIANT');
  const module = inserer("INSERT INTO modules (code, nom) VALUES ('M', 'M')");
  for (const [date, statut] of [['2030-01-01', 'ACTIVE'], ['2031-01-01', 'ANNULEE']]) {
    const seance = inserer(`INSERT INTO seances (titre, module_id, tuteur_id, mode, salle, date_debut, date_fin, places_max)
      VALUES ('Séance', ?, ?, 'PRESENTIEL', 'B05', ?, ?, 5)`, module, tuteur, `${date}T10:00`, `${date}T12:00`);
    inserer("INSERT INTO inscriptions (etudiant_id, seance_id, date_inscription, statut) VALUES (?, ?, '2026-12-01T10:00', ?)",
      etudiant, seance, statut);
  }
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
});
after(() => serveur.close());

test('TUT-47 : actives et annulées, les plus récentes en premier', async () => {
  const liste = await lire('etudiant@test.ma');
  assert.deepEqual(liste.map((i) => i.statut), ['ANNULEE', 'ACTIVE']);
});

test("TUT-47 : un étudiant ne voit pas l'historique d'un autre", async () => {
  assert.deepEqual(await lire('autre@test.ma'), []);
});
