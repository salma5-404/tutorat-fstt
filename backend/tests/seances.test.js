// TUT-7 (connexion, RO2) et TUT-9 (créer une séance, RG5) : cas limites, en complément de api.test.js
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT } from 'jose';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { formatLocal, migrer, db } = await import('../src/models/db.js');
const { app } = await import('../src/app.js');

const secret = new TextEncoder().encode(process.env.JWT_SECRET);
const dans = (heures) => formatLocal(new Date(Date.now() + heures * 3600e3));
let serveur, base, tuteur, moduleId, autreModule;

async function appel(methode, url, corps, jeton) {
  const r = await fetch(base + url, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(jeton && { authorization: `Bearer ${jeton}` }) },
    body: corps && JSON.stringify(corps),
  });
  return { code: r.status, donnees: await r.json() };
}
const creer = (plus) => appel('POST', '/seances', {
  titre: 'Séance', moduleId, mode: 'PRESENTIEL', salle: 'B05', dateDebut: dans(24), dateFin: dans(26), placesMax: 5, ...plus,
}, tuteur.jeton);
const signer = (cle, expiration) => new SignJWT({ role: 'ADMIN' }).setProtectedHeader({ alg: 'HS256' })
  .setSubject(String(tuteur.utilisateur.id)).setIssuedAt().setExpirationTime(expiration).sign(cle);

before(async () => {
  migrer();
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  tuteur = (await appel('POST', '/auth/register', {
    nom: 'Tuteur', prenom: 'Test', email: 'tuteur@test.ma', motDePasse: 'motdepasse', role: 'TUTEUR',
  })).donnees;
  const ajouter = db.prepare('INSERT INTO modules (code, nom) VALUES (?, ?)');
  moduleId = Number(ajouter.run('MATH', 'Maths').lastInsertRowid);
  autreModule = Number(ajouter.run('PROG', 'Programmation').lastInsertRowid);
});
after(() => serveur.close());

test('TUT-7 : la connexion accepte un e-mail en majuscules et ne renvoie jamais le hachage', async () => {
  const { code, donnees } = await appel('POST', '/auth/login', { email: ' TUTEUR@TEST.MA ', motDePasse: 'motdepasse' });
  assert.equal(code, 200);
  assert.equal(donnees.utilisateur.role, 'TUTEUR');
  assert.ok(!JSON.stringify(donnees).includes('hash'));
});

test('TUT-7 : même message pour un e-mail inconnu, un mauvais mot de passe ou un champ vide', async () => {
  const essais = [{ email: 'inconnu@test.ma', motDePasse: 'motdepasse' }, { email: 'tuteur@test.ma', motDePasse: 'faux' }, {}];
  const reponses = await Promise.all(essais.map((e) => appel('POST', '/auth/login', e)));
  assert.deepEqual(reponses.map((r) => r.code), [401, 401, 401]);
  assert.equal(new Set(reponses.map((r) => r.donnees.message)).size, 1);
});

test('TUT-7 RO2 : un jeton expiré ou signé avec un autre secret est refusé', async () => {
  const expire = await signer(secret, Math.floor(Date.now() / 1000) - 60);
  const falsifie = await signer(new TextEncoder().encode('un-autre-secret'), '1h');
  assert.equal((await appel('GET', '/auth/me', undefined, expire)).code, 401);
  assert.equal((await appel('GET', '/auth/me', undefined, falsifie)).code, 401);
});

test('TUT-7 RO2 : le rôle vient de la base, pas du jeton', async () => {
  const jetonAdmin = await signer(secret, '1h'); // signé correctement, mais annonce un faux rôle ADMIN
  assert.equal((await appel('POST', '/modules', { code: 'X', nom: 'X' }, jetonAdmin)).code, 403);
});

test('TUT-9 : une séance créée est PREVUE et appartient au tuteur connecté', async () => {
  const { code, donnees } = await creer({ tuteurId: 999, statut: 'TERMINEE' });
  assert.equal(code, 201);
  assert.equal(donnees.statut, 'PREVUE');
  assert.equal(donnees.tuteur.id, tuteur.utilisateur.id);
  assert.equal(donnees.placesRestantes, 5);
});

test('TUT-9 RG5 : seul le lieu correspondant au mode est enregistré', async () => {
  const lienVisio = 'https://meet.example.com/abc';
  const enLigne = (await creer({ mode: 'EN_LIGNE', lienVisio })).donnees;
  assert.equal(enLigne.salle, null);
  assert.equal(enLigne.lienVisio, lienVisio);
  assert.equal((await creer({ lienVisio })).donnees.lienVisio, null);
  assert.equal((await creer({ mode: 'AUTRE' })).donnees.regle, 'RG5');
});

test('TUT-9 : limites du nombre de places, module inconnu, visiteur non connecté', async () => {
  const codes = [];
  for (const placesMax of [1, 200, 201, -1]) codes.push((await creer({ placesMax })).code);
  assert.deepEqual(codes, [201, 201, 400, 400]);
  assert.equal((await creer({ moduleId: 999 })).code, 404);
  assert.equal((await appel('POST', '/seances', {})).code, 401);
});

test('TUT-9 : la liste se filtre par module, tuteur et date', async () => {
  const { donnees } = await creer({ moduleId: autreModule, dateDebut: dans(240), dateFin: dans(241) });
  const ids = async (filtre) => (await appel('GET', `/seances?${filtre}`)).donnees.map((s) => s.id);
  assert.deepEqual(await ids(`module=${autreModule}`), [donnees.id]);
  assert.deepEqual(await ids(`date=${donnees.dateDebut.slice(0, 10)}`), [donnees.id]);
  assert.ok((await ids(`tuteur=${tuteur.utilisateur.id}`)).includes(donnees.id));
  assert.deepEqual(await ids('tuteur=999'), []);
});
