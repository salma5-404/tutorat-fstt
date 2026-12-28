// Jeu de données fictif pour la démonstration. ATTENTION : efface les données existantes.
import { db, formatLocal, maintenant, migrer, transaction } from '../src/models/db.js';
import { hacher } from '../src/services/authService.js';

const MOT_DE_PASSE = 'Demo2026!';
migrer();

const dansJours = (jours, heure, minutes = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + jours);
  d.setHours(heure, minutes, 0, 0);
  return formatLocal(d);
};

transaction(() => {
  for (const t of ['inscriptions', 'seances', 'modules', 'utilisateurs']) db.exec(`DELETE FROM ${t}`);
  db.exec('DELETE FROM sqlite_sequence');

  const user = db.prepare('INSERT INTO utilisateurs (prenom, nom, email, role, mot_de_passe_hash) VALUES (?, ?, ?, ?, ?)');
  const U = {};
  for (const [cle, prenom, nom, role] of [
    ['admin', 'Admin', 'Démo', 'ADMIN'],
    ['yassine', 'Yassine', 'Tuteur-Démo', 'TUTEUR'],
    ['imane', 'Imane', 'Tutrice-Démo', 'TUTEUR'],
    ['nora', 'Nora', 'Étudiante-Démo', 'ETUDIANT'],
    ['karim', 'Karim', 'Étudiant-Démo', 'ETUDIANT'],
    ['lina', 'Lina', 'Étudiante-Démo', 'ETUDIANT'],
  ]) U[cle] = Number(user.run(prenom, nom, `${cle}@demo.test`, role, hacher(MOT_DE_PASSE)).lastInsertRowid);

  const mod = db.prepare('INSERT INTO modules (code, nom, description) VALUES (?, ?, ?)');
  const M = {};
  for (const [code, nom, description] of [
    ['MATH', 'Mathématiques', 'Analyse, algèbre et probabilités'],
    ['PROG', 'Programmation', 'Algorithmique, C, Java et Python'],
    ['ELEC', 'Électronique', 'Circuits, signaux et systèmes numériques'],
    ['PHYS', 'Physique', 'Mécanique, optique et thermodynamique'],
    ['BDD', 'Bases de données', 'Modélisation, SQL et administration'],
  ]) M[code] = Number(mod.run(code, nom, description).lastInsertRowid);

  const sea = db.prepare(`INSERT INTO seances (titre, description, module_id, tuteur_id, mode, salle, lien_visio, date_debut, date_fin, places_max, statut)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  // [titre, description, module, tuteur, lieu, jour, heure, durée, places]
  const lien = 'https://meet.example.com/';
  for (const [titre, desc, m, t, lieu, jour, h, duree, places] of [
    ['Intégrales multiples : méthode et exercices', 'Coordonnées polaires et exercices corrigés.', 'MATH', 'imane', 'Salle C12', 2, 10, 2, 8],
    ['Pointeurs et mémoire en C', 'Allocation dynamique et erreurs fréquentes.', 'PROG', 'yassine', lien + 'pointeurs', 3, 18, 1, 12],
    ['Amplificateur opérationnel : montages de base', 'Inverseur, sommateur et comparateur.', 'ELEC', 'imane', 'Labo E2', 5, 9, 2, 6],
  ]) {
    const enLigne = lieu.startsWith('https://');
    sea.run(titre, desc, M[m], U[t], enLigne ? 'EN_LIGNE' : 'PRESENTIEL', enLigne ? null : lieu, enLigne ? lieu : null,
      dansJours(jour, h), dansJours(jour, h + duree), places, 'PREVUE');
  }
});

console.log(`Données de démonstration créées (${maintenant()}).
Comptes : admin@demo.test, yassine@demo.test et imane@demo.test (tuteurs),
          nora@demo.test, karim@demo.test et lina@demo.test (étudiants)
Mot de passe commun : ${MOT_DE_PASSE}`);
