// TUT-17 : modifier une séance (RG4, RG5, places >= inscrits, recalcul du statut RG3)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { formatLocal, migrer, db } = await import('../src/models/db.js');
const { app } = await import('../src/app.js');

const dans = (heures) => formatLocal(new Date(Date.now() + heures * 3600e3));
let serveur, base, tuteur, autreTuteur, etudiants, moduleId;

async function appel(methode, url, corps, jeton) {
  const r = await fetch(base + url, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(jeton && { authorization: `Bearer ${jeton}` }) },
    body: corps && JSON.stringify(corps),
  });
  return { code: r.status, donnees: await r.json() };
}
const compte = async (nom, role) => (await appel('POST', '/auth/register', {
  nom, prenom: 'Test', email: `${nom}@test.ma`, motDePasse: 'motdepasse', role,
})).donnees;
const corps = (plus) => ({
  titre: 'Séance', mode: 'PRESENTIEL', salle: 'B05', dateDebut: dans(24), dateFin: dans(26), placesMax: 3, ...plus,
});
const creer = async (plus) => (await appel('POST', '/seances', { ...corps(plus), moduleId }, tuteur.jeton)).donnees;
const modifier = (id, plus, jeton = tuteur.jeton) => appel('PUT', `/seances/${id}`, corps(plus), jeton);
const inscrire = (id, etudiant) => appel('POST', `/seances/${id}/inscriptions`, undefined, etudiant.jeton);

before(async () => {
  migrer();
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  tuteur = await compte('tuteur', 'TUTEUR');
  autreTuteur = await compte('autre', 'TUTEUR');
  etudiants = [await compte('etudiant1', 'ETUDIANT'), await compte('etudiant2', 'ETUDIANT')];
  moduleId = Number(db.prepare('INSERT INTO modules (code, nom) VALUES (?, ?)').run('MATH', 'Maths').lastInsertRowid);
});
after(() => serveur.close());

test('TUT-17 : le tuteur modifie horaire, mode, lien et places', async () => {
  const s = await creer();
  const plus = { titre: 'Nouveau titre', mode: 'EN_LIGNE', lienVisio: 'https://meet.test/abc', dateDebut: dans(48), dateFin: dans(50), placesMax: 8 };
  const { code, donnees } = await modifier(s.id, plus);
  assert.equal(code, 200);
  assert.equal(donnees.titre, 'Nouveau titre');
  assert.equal(donnees.mode, 'EN_LIGNE');
  assert.equal(donnees.salle, null);
  assert.equal(donnees.lienVisio, 'https://meet.test/abc');
  assert.equal(donnees.dateDebut, plus.dateDebut);
  assert.equal(donnees.placesMax, 8);
});

test('TUT-17 / RG3 : places >= inscrits, et le statut est recalculé', async () => {
  const s = await creer();
  for (const e of etudiants) assert.equal((await inscrire(s.id, e)).code, 201);
  const trop = await modifier(s.id, { placesMax: 1 });
  assert.equal(trop.code, 409);
  assert.equal((await appel('GET', `/seances/${s.id}`)).donnees.placesMax, 3);
  const pleine = await modifier(s.id, { placesMax: 2 });
  assert.equal(pleine.code, 200);
  assert.equal(pleine.donnees.statut, 'COMPLETE');
  assert.equal((await modifier(s.id, { placesMax: 4 })).donnees.statut, 'PREVUE');
});

test('TUT-17 / RG5 : salle ou lien obligatoire, date future', async () => {
  const s = await creer();
  for (const plus of [{ salle: '' }, { mode: 'EN_LIGNE', lienVisio: 'abc' }, { dateDebut: dans(-2) }, { dateFin: dans(23) }, { placesMax: 0 }]) {
    assert.equal((await modifier(s.id, plus)).code, 400, JSON.stringify(plus));
  }
});

test('TUT-17 / RG4 : une séance annulée ou commencée ne se modifie plus', async () => {
  const annulee = await creer();
  await appel('PATCH', `/seances/${annulee.id}/statut`, { statut: 'ANNULEE' }, tuteur.jeton);
  const commencee = await creer();
  db.prepare('UPDATE seances SET date_debut = ? WHERE id = ?').run(dans(-1), commencee.id);
  for (const { id } of [annulee, commencee]) {
    const { code, donnees } = await modifier(id);
    assert.equal(code, 409);
    assert.equal(donnees.regle, 'RG4');
  }
});

test('TUT-17 : seul le tuteur de la séance peut la modifier', async () => {
  const s = await creer();
  assert.equal((await modifier(s.id, {}, autreTuteur.jeton)).code, 403);
  assert.equal((await modifier(s.id, {}, etudiants[0].jeton)).code, 403);
  assert.equal((await modifier(s.id, {}, null)).code, 401);
  assert.equal((await modifier(99999)).code, 404);
});
