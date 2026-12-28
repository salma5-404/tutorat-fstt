// TUT-11, TUT-12 : inscriptions - règles RG1, RG2, RG3, RG4, RG7
import { db, maintenant, transaction } from '../models/db.js';
import { ErreurMetier } from './erreurs.js';
import { recalculerStatut, trouverSeance } from './seanceService.js';

/** TUT-11 : tout se passe dans une transaction verrouillée, donc pas de sur-réservation. */
export function inscrire(seanceId, utilisateur) {
  return transaction(() => {
    const s = trouverSeance(seanceId, utilisateur);
    if (s.tuteur.id === utilisateur.id) throw new ErreurMetier(403, 'Vous animez cette séance : inscription impossible.', 'RG7');
    if (s.monInscriptionId) throw new ErreurMetier(409, 'Vous êtes déjà inscrit à cette séance.', 'RG2');
    if (s.statut === 'COMPLETE' || s.placesRestantes <= 0) throw new ErreurMetier(409, 'Cette séance est complète.', 'RG1');
    if (s.statut !== 'PREVUE' || s.commencee) throw new ErreurMetier(409, "Cette séance n'est plus ouverte aux inscriptions.", 'RG1');
    db.prepare('INSERT INTO inscriptions (etudiant_id, seance_id, date_inscription) VALUES (?, ?, ?)')
      .run(utilisateur.id, seanceId, maintenant());
    recalculerStatut(seanceId); // RG3 : passe à COMPLETE si c'était la dernière place
    return trouverSeance(seanceId, utilisateur);
  });
}

/** TUT-12 : l'inscription passe à ANNULEE, elle n'est jamais effacée (historique). */
export function desinscrire(inscriptionId, utilisateur) {
  return transaction(() => {
    const i = db.prepare('SELECT * FROM inscriptions WHERE id = ? AND etudiant_id = ?').get(inscriptionId, utilisateur.id);
    if (!i) throw new ErreurMetier(404, 'Inscription introuvable.');
    if (i.statut !== 'ACTIVE') throw new ErreurMetier(409, 'Cette inscription est déjà annulée.');
    const s = trouverSeance(i.seance_id);
    if (!['PREVUE', 'COMPLETE'].includes(s.statut) || s.commencee) {
      throw new ErreurMetier(409, 'La désinscription est possible uniquement avant le début de la séance.', 'RG4');
    }
    db.prepare("UPDATE inscriptions SET statut = 'ANNULEE' WHERE id = ?").run(inscriptionId);
    recalculerStatut(i.seance_id); // RG3 : COMPLETE redevient PREVUE
    return trouverSeance(i.seance_id, utilisateur);
  });
}
