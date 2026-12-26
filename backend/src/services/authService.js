const bcrypt = require('bcrypt');
const db = require('../db');

function erreur(status, message) {
  return Object.assign(new Error(message), { status });
}

async function inscrire({ nom, prenom, email, motDePasse, role }) {
  const champs = [nom, prenom, email, motDePasse];
  if (champs.some((c) => typeof c !== 'string' || !c.trim())) {
    throw erreur(400, 'Tous les champs sont obligatoires');
  }
  if (!['ETUDIANT', 'TUTEUR'].includes(role)) {
    throw erreur(400, 'Rôle invalide');
  }
  const hash = await bcrypt.hash(motDePasse, 10);
  try {
    const { rows } = await db.query(
      `INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nom, prenom, email, role`,
      [nom.trim(), prenom.trim(), email.trim().toLowerCase(), hash, role]
    );
    return rows[0];
  } catch (e) {
    if (e.code === '23505') throw erreur(409, 'Cet e-mail existe déjà');
    throw e;
  }
}

module.exports = { inscrire };