const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');

const compte = {
  nom: 'Test', prenom: 'Jest', email: `jest${Date.now()}@fstt.ma`,
  motDePasse: 'secret123', role: 'ETUDIANT',
};
const inscrire = (data) => request(app).post('/api/auth/register').send(data);

afterAll(async () => {
  await db.query('DELETE FROM utilisateurs WHERE email = $1', [compte.email]);
  await db.end();
});

test('crée un compte (201) sans renvoyer le mot de passe', async () => {
  const res = await inscrire(compte);
  expect(res.status).toBe(201);
  expect(res.body.motDePasse).toBeUndefined();
});

test('refuse un e-mail existant (409)', async () => {
  expect((await inscrire(compte)).status).toBe(409);
});

test('refuse le rôle ADMIN (400)', async () => {
  expect((await inscrire({ ...compte, role: 'ADMIN' })).status).toBe(400);
});