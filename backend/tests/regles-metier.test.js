// Sprint 2 - Tests des règles métier RG1, RG2, RG3, RG4 et RG7 (TUT-11, TUT-12, TUT-13)
// Les tests passent uniquement par l'API, comme le ferait l'interface.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secret-reserve-aux-tests';
const { db, formatLocal, migrer } = await import('../src/models/db.js');
const { app } = await import('../src/app.js');

let serveur, base, moduleId;
const jeton = {}; // jeton de chaque compte de test
const dans = (heures) => formatLocal(new Date(Date.now() + heures * 3600e3));

async function appel(methode, url, compte, corps) {
  const r = await fetch(base + url, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(compte && { authorization: `Bearer ${jeton[compte]}` }) },
    body: corps && JSON.stringify(corps),
  });
  return { code: r.status, donnees: await r.json() };
}

async function creerCompte(nom, role) {
  const { code, donnees } = await appel('POST', '/auth/register', null, {
    nom, prenom: 'Test', email: `${nom}@test.ma`, motDePasse: 'motdepasse', role,
  });
  assert.equal(code, 201, donnees.message);
  jeton[nom] = donnees.jeton;
}

async function creerSeance(placesMax) {
  const { code, donnees } = await appel('POST', '/seances', 'tuteur', {
    titre: 'Séance', moduleId, mode: 'PRESENTIEL', salle: 'B05', dateDebut: dans(24), dateFin: dans(26), placesMax,
  });
  assert.equal(code, 201, donnees.message);
  return donnees.id;
}

const lire = async (id, compte) => (await appel('GET', `/seances/${id}`, compte)).donnees;
const inscrire = (id, compte) => appel('POST', `/seances/${id}/inscriptions`, compte);
const desinscrire = async (id, compte) => appel('DELETE', `/inscriptions/${(await lire(id, compte)).monInscriptionId}`, compte);
const changerStatut = (id, statut, compte = 'tuteur') => appel('PATCH', `/seances/${id}/statut`, compte, { statut });
/** Simule le temps qui passe : la séance a commencé il y a une heure. */
const demarrer = (id) => db.prepare('UPDATE seances SET date_debut = ?, date_fin = ? WHERE id = ?').run(dans(-1), dans(1), id);
/** La séance est finie depuis une heure. */
const finir = (id) => db.prepare('UPDATE seances SET date_debut = ?, date_fin = ? WHERE id = ?').run(dans(-3), dans(-1), id);
const nbActives = (id) => db.prepare("SELECT COUNT(*) AS n FROM inscriptions WHERE seance_id = ? AND statut = 'ACTIVE'").get(id).n;

before(async () => {
  migrer();
  serveur = app.listen(0);
  await new Promise((ok) => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  moduleId = Number(db.prepare("INSERT INTO modules (code, nom) VALUES ('MATH', 'Maths')").run().lastInsertRowid);
  for (const nom of ['tuteur', 'tuteur2']) await creerCompte(nom, 'TUTEUR');
  for (const nom of ['e1', 'e2', 'e3', 'e4', 'e5']) await creerCompte(nom, 'ETUDIANT');
});
after(() => serveur.close());

describe('RG1 : pas d’inscription au-delà de la capacité', () => {
  test('une séance complète refuse une nouvelle inscription (409)', async () => {
    const id = await creerSeance(1);
    assert.equal((await inscrire(id, 'e1')).code, 201);
    assert.equal((await inscrire(id, 'e2')).code, 409);
    assert.equal(nbActives(id), 1);
  });

  test('5 demandes simultanées pour 2 places : exactement 2 réussissent', async () => {
    const id = await creerSeance(2);
    const reponses = await Promise.all(['e1', 'e2', 'e3', 'e4', 'e5'].map((e) => inscrire(id, e)));
    assert.deepEqual(reponses.map((r) => r.code).sort(), [201, 201, 409, 409, 409]);
    assert.equal(nbActives(id), 2);
  });

  test('une séance annulée ou terminée refuse les inscriptions', async () => {
    const annulee = await creerSeance(3);
    await changerStatut(annulee, 'ANNULEE');
    assert.equal((await inscrire(annulee, 'e1')).code, 409);
    const terminee = await creerSeance(3);
    finir(terminee);
    await changerStatut(terminee, 'TERMINEE');
    assert.equal((await inscrire(terminee, 'e1')).code, 409);
  });

  test('un visiteur non connecté ne peut pas s’inscrire (401)', async () => {
    assert.equal((await inscrire(await creerSeance(3), null)).code, 401);
  });
});

describe('RG2 : une seule inscription active par étudiant et par séance', () => {
  test('une deuxième inscription est refusée (409)', async () => {
    const id = await creerSeance(3);
    await inscrire(id, 'e1');
    assert.equal((await inscrire(id, 'e1')).code, 409);
    assert.equal((await lire(id)).placesRestantes, 2);
  });

  test('la base de données refuse aussi le doublon', async () => {
    const id = await creerSeance(3);
    await inscrire(id, 'e1');
    const dupliquer = db.prepare(`INSERT INTO inscriptions (etudiant_id, seance_id, date_inscription, statut)
      SELECT etudiant_id, seance_id, date_inscription, 'ACTIVE' FROM inscriptions WHERE seance_id = ?`);
    assert.throws(() => dupliquer.run(id), /UNIQUE/);
  });

  test('on peut se réinscrire après une désinscription, l’ancienne ligne est conservée', async () => {
    const id = await creerSeance(3);
    await inscrire(id, 'e1');
    await desinscrire(id, 'e1');
    assert.equal((await inscrire(id, 'e1')).code, 201);
    const statuts = db.prepare('SELECT statut FROM inscriptions WHERE seance_id = ? ORDER BY id').all(id).map((l) => l.statut);
    assert.deepEqual(statuts, ['ANNULEE', 'ACTIVE']);
  });
});

describe('RG3 : bascule automatique PREVUE <-> COMPLETE', () => {
  test('la dernière place fait passer à COMPLETE, une désinscription ramène à PREVUE', async () => {
    const id = await creerSeance(2);
    await inscrire(id, 'e1');
    assert.equal((await lire(id)).statut, 'PREVUE');
    await inscrire(id, 'e2');
    assert.equal((await lire(id)).statut, 'COMPLETE');
    assert.equal((await lire(id)).placesRestantes, 0);
    await desinscrire(id, 'e1');
    assert.equal((await lire(id)).statut, 'PREVUE');
    assert.equal((await lire(id)).placesRestantes, 1);
  });

  test('la place libérée peut être reprise par un autre étudiant', async () => {
    const id = await creerSeance(1);
    await inscrire(id, 'e1');
    await desinscrire(id, 'e1');
    assert.equal((await inscrire(id, 'e2')).code, 201);
    assert.equal((await lire(id)).statut, 'COMPLETE');
  });
});

describe('RG4 : désinscription et annulation uniquement avant le début', () => {
  test('la désinscription est refusée après le début', async () => {
    const id = await creerSeance(3);
    await inscrire(id, 'e1');
    demarrer(id);
    assert.equal((await desinscrire(id, 'e1')).code, 409);
    assert.equal(nbActives(id), 1);
  });

  test('un étudiant ne peut pas annuler l’inscription d’un autre', async () => {
    const id = await creerSeance(3);
    await inscrire(id, 'e1');
    const { monInscriptionId } = await lire(id, 'e1');
    assert.ok([403, 404].includes((await appel('DELETE', `/inscriptions/${monInscriptionId}`, 'e2')).code));
    assert.equal(nbActives(id), 1);
  });

  test('le tuteur annule avant le début, même si la séance est complète', async () => {
    const id = await creerSeance(1);
    await inscrire(id, 'e1');
    assert.equal((await changerStatut(id, 'ANNULEE')).code, 200);
    assert.equal((await lire(id)).statut, 'ANNULEE');
  });

  test('annulation refusée après le début, clôture acceptée après la fin', async () => {
    const id = await creerSeance(3);
    assert.equal((await changerStatut(id, 'TERMINEE')).code, 409); // pas encore commencée
    demarrer(id);
    assert.equal((await changerStatut(id, 'ANNULEE')).code, 409);
    finir(id);
    assert.equal((await changerStatut(id, 'TERMINEE')).code, 200);
  });

  test('ANNULEE et TERMINEE sont des états finaux', async () => {
    const annulee = await creerSeance(3);
    await changerStatut(annulee, 'ANNULEE');
    const terminee = await creerSeance(3);
    finir(terminee);
    await changerStatut(terminee, 'TERMINEE');
    for (const id of [annulee, terminee]) {
      for (const statut of ['ANNULEE', 'TERMINEE']) assert.equal((await changerStatut(id, statut)).code, 409);
    }
  });

  test('seul le tuteur de la séance change son statut (403)', async () => {
    const id = await creerSeance(3);
    assert.equal((await changerStatut(id, 'ANNULEE', 'tuteur2')).code, 403);
    assert.equal((await changerStatut(id, 'ANNULEE', 'e1')).code, 403);
    assert.equal((await lire(id)).statut, 'PREVUE');
  });
});

describe('RG7 : un tuteur ne s’inscrit pas à sa propre séance', () => {
  test('refus pour le tuteur de la séance (403), accepté pour un autre tuteur', async () => {
    const id = await creerSeance(3);
    assert.equal((await inscrire(id, 'tuteur')).code, 403);
    assert.equal(nbActives(id), 0);
    assert.equal((await inscrire(id, 'tuteur2')).code, 201);
  });
});
