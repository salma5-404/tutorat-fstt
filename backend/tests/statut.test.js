// TUT-13 : changements de statut d'une séance (RG4)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { db, migrer } = await import('../src/models/db.js');
const { hacher } = await import('../src/services/authService.js');
const { app } = await import('../src/app.js');

let serveur, base, tuteurId, moduleId;
const jetons = {};

async function appel(methode, url, corps, jeton) {
  const r = await fetch(base + url, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(jeton && { authorization: `Bearer ${jeton}` }) },
    body: corps && JSON.stringify(corps),
  });
  return { code: r.status, donnees: await r.json() };
}
const tuteur = (email) => Number(db
  .prepare("INSERT INTO utilisateurs (nom, prenom, email, role, mot_de_passe_hash) VALUES ('A', 'A', ?, 'TUTEUR', ?)")
  .run(email, hacher('motdepasse')).lastInsertRowid);
const seance = (debut) => Number(db.prepare(`
  INSERT INTO seances (titre, module_id, tuteur_id, mode, salle, date_debut, date_fin, places_max)
  VALUES ('Séance', ?, ?, 'PRESENTIEL', 'B05', ?, '2035-01-01T12:00', 5)`)
  .run(moduleId, tuteurId, debut).lastInsertRowid);
const changer = (id, statut, qui = 'un') => appel('PATCH', `/seances/${id}/statut`, { statut }, jetons[qui]);

before(async () => {
  migrer();
  tuteurId = tuteur('un@test.ma');
  tuteur('deux@test.ma');
  moduleId = Number(db.prepare("INSERT INTO modules (code, nom) VALUES ('M', 'M')").run().lastInsertRowid);
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  for (const nom of ['un', 'deux']) {
    jetons[nom] = (await appel('POST', '/auth/login', { email: `${nom}@test.ma`, motDePasse: 'motdepasse' })).donnees.jeton;
  }
});
after(() => serveur.close());

test('TUT-13 : annuler avant le début, puis statut définitif', async () => {
  const id = seance('2034-01-01T10:00');
  assert.equal((await changer(id, 'ANNULEE', 'deux')).code, 403);
  assert.equal((await changer(id, 'TERMINEE')).code, 409);
  assert.equal((await changer(id, 'ANNULEE')).donnees.statut, 'ANNULEE');
  assert.equal((await changer(id, 'TERMINEE')).code, 409);
});

test('TUT-13 : terminer seulement après le début', async () => {
  const id = seance('2020-01-01T10:00');
  assert.equal((await changer(id, 'ANNULEE')).code, 409);
  assert.equal((await changer(id, 'TERMINEE')).donnees.statut, 'TERMINEE');
});
