// TUT-13 : annuler une séance ou la marquer terminée (RG4)
import { db, maintenant, transaction } from '../models/db.js';
import { ErreurMetier } from './erreurs.js';
import { trouverSeance } from './seanceService.js';

export function changerStatut(id, statut, tuteur) {
  return transaction(() => {
    const s = trouverSeance(id, tuteur);
    if (s.tuteur.id !== tuteur.id) throw new ErreurMetier(403, 'Cette séance appartient à un autre tuteur.');
    if (!['ANNULEE', 'TERMINEE'].includes(statut)) throw new ErreurMetier(400, 'Statut demandé invalide.');
    if (!['PREVUE', 'COMPLETE'].includes(s.statut)) {
      throw new ErreurMetier(409, 'Une séance annulée ou terminée ne change plus de statut.', 'RG4');
    }
    const commencee = s.dateDebut <= maintenant();
    if (statut === 'ANNULEE' && commencee) throw new ErreurMetier(409, 'La séance a déjà commencé : annulation impossible.', 'RG4');
    if (statut === 'TERMINEE' && !commencee) throw new ErreurMetier(409, "La séance n'a pas encore commencé.", 'RG4');
    db.prepare('UPDATE seances SET statut = ? WHERE id = ?').run(statut, id);
    return trouverSeance(id, tuteur);
  });
}
