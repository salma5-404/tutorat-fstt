// Tests d'intégration de l'API. Chaque test cite la story et la règle vérifiée.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { db, formatLocal, migrer } = await import('../src/models/db.js');
const { hacher } = await import('../src/services/authService.js');
const { app } = await import('../src/app.js');

let serveur, base, moduleId;
const J = {}; // jetons
const dans = (heures) => formatLocal(new Date(Date.now() + heures * 3600e3));

async function appel(methode, url, { jeton, corps } = {}) {
  const r = await fetch(base + url, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(jeton && { authorization: `Bearer ${jeton}` }) },
    body: corps && JSON.stringify(corps),
  });
  return { code: r.status, ...{ donnees: await r.json() } };
}
const compte = (cle, role) => ({ nom: cle, prenom: 'Test', email: `${cle}@test.ma`, motDePasse: 'motdepasse', role });
const seanceValide = (plus = {}) => ({
  titre: 'Séance', moduleId, mode: 'PRESENTIEL', salle: 'B05', dateDebut: dans(24), dateFin: dans(26), placesMax: 3, ...plus,
});
async function nouvelleSeance(plus, jeton = J.tuteur) {
  const r = await appel('POST', '/seances', { jeton, corps: seanceValide(plus) });
  assert.equal(r.code, 201, JSON.stringify(r.donnees));
  return r.donnees.id;
}

before(async () => {
  migrer();
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  db.prepare("INSERT INTO utilisateurs (nom, prenom, email, role, mot_de_passe_hash) VALUES ('A', 'A', 'admin@test.ma', 'ADMIN', ?)").run(hacher('motdepasse'));
  J.admin = (await appel('POST', '/auth/login', { corps: { email: 'admin@test.ma', motDePasse: 'motdepasse' } })).donnees.jeton;
  for (const [cle, role] of [['tuteur', 'TUTEUR'], ['tuteur2', 'TUTEUR'], ['e1', 'ETUDIANT'], ['e2', 'ETUDIANT']]) {
    J[cle] = (await appel('POST', '/auth/register', { corps: compte(cle, role) })).donnees.jeton;
  }
  moduleId = (await appel('POST', '/modules', { jeton: J.admin, corps: { code: 'MATH', nom: 'Maths' } })).donnees.id;
});
after(() => serveur.close());

test('TUT-6 RO1 : e-mail unique, rôle ADMIN refusé, mot de passe haché', async () => {
  assert.equal((await appel('POST', '/auth/register', { corps: compte('E1', 'ETUDIANT') })).code, 409);
  assert.equal((await appel('POST', '/auth/register', { corps: compte('pirate', 'ADMIN') })).code, 400);
  assert.equal((await appel('POST', '/auth/register', { corps: { ...compte('x', 'ETUDIANT'), motDePasse: 'court' } })).code, 400);
  const { h } = db.prepare("SELECT mot_de_passe_hash AS h FROM utilisateurs WHERE email = 'e1@test.ma'").get();
  assert.ok(!h.includes('motdepasse'));
});

test('TUT-7 RO2 : 401 si identifiants ou jeton invalides, 403 si mauvais rôle', async () => {
  assert.equal((await appel('POST', '/auth/login', { corps: { email: 'e1@test.ma', motDePasse: 'faux' } })).code, 401);
  assert.equal((await appel('GET', '/auth/me', { jeton: 'faux' })).code, 401);
  assert.equal((await appel('GET', '/auth/me')).code, 401);
  assert.equal((await appel('POST', '/modules', { jeton: J.e1, corps: {} })).code, 403);
  assert.equal((await appel('POST', '/seances', { jeton: J.e1, corps: seanceValide() })).code, 403);
});

test('TUT-8 RG8 : un module utilisé est archivé, un module libre est supprimé', async () => {
  const creer = async (code) => (await appel('POST', '/modules', { jeton: J.admin, corps: { code, nom: code } })).donnees.id;
  const libre = await creer('LIBRE');
  const utilise = await creer('UTILISE');
  await nouvelleSeance({ moduleId: utilise });
  assert.equal((await appel('DELETE', `/modules/${libre}`, { jeton: J.admin })).donnees.resultat, 'SUPPRIME');
  assert.equal((await appel('DELETE', `/modules/${utilise}`, { jeton: J.admin })).donnees.resultat, 'ARCHIVE');
  assert.equal((await appel('POST', '/seances', { jeton: J.tuteur, corps: seanceValide({ moduleId: utilise }) })).code, 400);
});

test('TUT-9 RG5 : salle, lien, date et places sont contrôlés', async () => {
  for (const faux of [
    { salle: ' ' }, { mode: 'EN_LIGNE', lienVisio: '' }, { mode: 'EN_LIGNE', lienVisio: 'javascript:alert(1)' },
    { dateDebut: dans(-2) }, { dateFin: dans(23) }, { placesMax: 0 }, { placesMax: 1.5 }, { dateDebut: '2027-02-31T10:00' },
  ]) assert.equal((await appel('POST', '/seances', { jeton: J.tuteur, corps: seanceValide(faux) })).code, 400, JSON.stringify(faux));
  await nouvelleSeance({ mode: 'EN_LIGNE', lienVisio: 'https://meet.example.com/x' });
});

test('TUT-10 : filtres du catalogue, lien masqué aux visiteurs', async () => {
  const id = await nouvelleSeance({ titre: 'Titre 100% unique', mode: 'EN_LIGNE', lienVisio: 'https://meet.example.com/y' });
  const liste = (await appel('GET', '/seances?mode=EN_LIGNE&statut=PREVUE&aVenir=1&q=100%25')).donnees;
  assert.deepEqual(liste.map((s) => s.id), [id]);
  assert.equal(liste[0].lienVisio, null);
  assert.ok((await appel('GET', `/seances/${id}`, { jeton: J.e1 })).donnees.lienVisio);
  assert.equal((await appel('GET', '/seances?date=1999-01-01')).donnees.length, 0);
});

