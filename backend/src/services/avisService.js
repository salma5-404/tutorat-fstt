// TUT-15 : déposer un avis - règle RG6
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
