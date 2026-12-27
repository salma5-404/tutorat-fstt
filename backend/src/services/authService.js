// TUT-6 (inscription) et TUT-7 (connexion) - règles RO1 et RO2
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { SignJWT, jwtVerify } from 'jose';
import { db, dossierDonnees } from '../models/db.js';
import { ErreurMetier, texte } from './erreurs.js';

function lireSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  // Sans variable d'environnement, un secret aléatoire est créé une fois (dossier ignoré par Git).
  const fichier = path.join(dossierDonnees, '.jwt-secret');
  if (!existsSync(fichier)) {
    mkdirSync(dossierDonnees, { recursive: true });
    writeFileSync(fichier, randomBytes(48).toString('hex'), { mode: 0o600 });
  }
  return readFileSync(fichier, 'utf8');
}
const secret = new TextEncoder().encode(lireSecret());

/** RO2 : le mot de passe n'est jamais stocké en clair (scrypt + sel aléatoire). */
export function hacher(motDePasse) {
  const sel = randomBytes(16);
  return `${sel.toString('hex')}:${scryptSync(motDePasse, sel, 64).toString('hex')}`;
}
function verifier(motDePasse, stocke) {
  const [sel, hash] = stocke.split(':');
  return timingSafeEqual(scryptSync(motDePasse, Buffer.from(sel, 'hex'), 64), Buffer.from(hash, 'hex'));
}

const publique = ({ id, nom, prenom, email, role }) => ({ id, nom, prenom, email, role });

async function session(utilisateur) {
  const jeton = await new SignJWT({ role: utilisateur.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(utilisateur.id))
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(secret);
  return { jeton, utilisateur: publique(utilisateur) };
}

export function trouverUtilisateur(id) {
  const u = db.prepare('SELECT * FROM utilisateurs WHERE id = ?').get(id);
  return u ? publique(u) : null;
}

export async function lireJeton(jeton) {
  const { payload } = await jwtVerify(jeton, secret, { algorithms: ['HS256'] });
  return trouverUtilisateur(Number(payload.sub));
}

export async function inscrireCompte(donnees) {
  const nom = texte(donnees.nom, 'Nom', { max: 60 });
  const prenom = texte(donnees.prenom, 'Prénom', { max: 60 });
  const email = texte(donnees.email, 'E-mail', { max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErreurMetier(400, 'Adresse e-mail invalide.', 'RO1');
  const motDePasse = typeof donnees.motDePasse === 'string' ? donnees.motDePasse : '';
  if (motDePasse.length < 8 || motDePasse.length > 128) {
    throw new ErreurMetier(400, 'Le mot de passe doit contenir entre 8 et 128 caractères.', 'RO2');
  }
  // Les comptes ADMIN sont créés par script uniquement (RO1).
  if (!['ETUDIANT', 'TUTEUR'].includes(donnees.role)) throw new ErreurMetier(400, 'Choisissez le rôle Étudiant ou Tuteur.', 'RO1');
  if (db.prepare('SELECT 1 FROM utilisateurs WHERE email = ?').get(email)) {
    throw new ErreurMetier(409, 'Un compte existe déjà avec cette adresse e-mail.', 'RO1');
  }
  const { lastInsertRowid } = db
    .prepare('INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(nom, prenom, email, hacher(motDePasse), donnees.role);
  return session(trouverUtilisateur(Number(lastInsertRowid)));
}

export async function connecter({ email, motDePasse }) {
  const u = db.prepare('SELECT * FROM utilisateurs WHERE email = ?').get(String(email ?? '').trim());
  if (!u || !verifier(String(motDePasse ?? ''), u.mot_de_passe_hash)) {
    throw new ErreurMetier(401, 'E-mail ou mot de passe incorrect.', 'RO2');
  }
  return session(u);
}
