// TUT-8 : tests de la gestion des modules (RG8, RO2)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { db, migrer } = await import('../src/models/db.js');
const { hacher } = await import('../src/services/authService.js');
const { app } = await import('../src/app.js');

let serveur, base, jeton;

async function appel(methode, url, corps, j = jeton) {
  const r = await fetch(base + url, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(j && { authorization: `Bearer ${j}` }) },
    body: corps && JSON.stringify(corps),
  });
  return { code: r.status, donnees: await r.json() };
}
const creer = (code) => appel('POST', '/modules', { code, nom: code });
const utilisateur = (email, role) => Number(db
  .prepare("INSERT INTO utilisateurs (nom, prenom, email, role, mot_de_passe_hash) VALUES ('A', 'A', ?, ?, ?)")
  .run(email, role, hacher('motdepasse')).lastInsertRowid);

before(async () => {
  migrer();
  utilisateur('admin@test.ma', 'ADMIN');
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  jeton = (await appel('POST', '/auth/login', { email: 'admin@test.ma', motDePasse: 'motdepasse' }, null)).donnees.jeton;
});
after(() => serveur.close());

test('TUT-8 : création, code unique, modification', async () => {
  const { code, donnees } = await creer('MATH');
  assert.equal(code, 201);
  assert.equal((await creer('math')).code, 409);
  const modifie = await appel('PUT', `/modules/${donnees.id}`, { code: 'MATH', nom: 'Mathématiques' });
  assert.equal(modifie.donnees.nom, 'Mathématiques');
});

test('TUT-8 RO2 : un visiteur ne peut pas créer de module', async () => {
  assert.equal((await appel('POST', '/modules', { code: 'X', nom: 'X' }, null)).code, 401);
});

test('TUT-8 RG8 : module utilisé archivé, module libre supprimé', async () => {
  const libre = (await creer('LIBRE')).donnees.id;
  const utilise = (await creer('UTILISE')).donnees.id;
  const tuteur = utilisateur('tuteur@test.ma', 'TUTEUR');
  db.prepare(`INSERT INTO seances (titre, module_id, tuteur_id, mode, salle, date_debut, date_fin, places_max)
    VALUES ('Séance', ?, ?, 'PRESENTIEL', 'B05', '2030-01-01T10:00', '2030-01-01T12:00', 5)`).run(utilise, tuteur);
  assert.equal((await appel('DELETE', `/modules/${libre}`)).donnees.resultat, 'SUPPRIME');
  assert.equal((await appel('DELETE', `/modules/${utilise}`)).donnees.resultat, 'ARCHIVE');
});
