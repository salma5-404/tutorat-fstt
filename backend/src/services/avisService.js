// TUT-15, TUT-16 : avis et moyenne - règle RG6
import { db, maintenant, transaction } from '../models/db.js';
import { ErreurMetier, identifiant, texte } from './erreurs.js';

export function deposerAvis(d, utilisateur) {
  const inscriptionId = identifiant(d.inscriptionId);
  const note = d.note;
  if (!Number.isInteger(note) || note < 1 || note > 5) throw new ErreurMetier(400, 'Choisissez une note de 1 à 5.', 'RG6');
  const commentaire = texte(d.commentaire, 'Commentaire', { max: 600 });
  return transaction(() => {
    const i = db.prepare(`
      SELECT i.*, s.statut AS seance_statut FROM inscriptions i JOIN seances s ON s.id = i.seance_id
      WHERE i.id = ?`).get(inscriptionId);
    if (!i || i.etudiant_id !== utilisateur.id || i.statut !== 'ACTIVE') {
      throw new ErreurMetier(403, "Vous n'étiez pas inscrit à cette séance.", 'RG6');
    }
    if (i.seance_statut !== 'TERMINEE') throw new ErreurMetier(400, "La séance n'est pas encore terminée.", 'RG6');
    if (db.prepare('SELECT 1 FROM avis WHERE inscription_id = ?').get(i.id)) {
      throw new ErreurMetier(409, 'Vous avez déjà donné votre avis sur cette séance.', 'RG6');
    }
    db.prepare('INSERT INTO avis (inscription_id, note, commentaire, date_creation) VALUES (?, ?, ?, ?)')
      .run(i.id, note, commentaire, maintenant());
    return { inscriptionId: i.id, note, commentaire };
  });
}

/** TUT-16 : moyenne arrondie à 0,1 et commentaires, du plus récent au plus ancien. */
export function avisTuteur(id) {
  const tuteur = db.prepare("SELECT id, nom, prenom FROM utilisateurs WHERE id = ? AND role = 'TUTEUR'").get(id);
  if (!tuteur) throw new ErreurMetier(404, 'Tuteur introuvable.');
  const avis = db.prepare(`
    SELECT a.id, a.note, a.commentaire, a.date_creation AS date, u.prenom AS auteur,
           s.titre AS seance, m.nom AS module
    FROM avis a
    JOIN inscriptions i ON i.id = a.inscription_id
    JOIN utilisateurs u ON u.id = i.etudiant_id
    JOIN seances s ON s.id = i.seance_id
    JOIN modules m ON m.id = s.module_id
    WHERE s.tuteur_id = ? ORDER BY a.date_creation DESC, a.id DESC`).all(id);
  const total = avis.reduce((somme, a) => somme + a.note, 0);
  return { tuteur, nombre: avis.length, moyenne: avis.length ? Math.round((total / avis.length) * 10) / 10 : null, avis };
}
