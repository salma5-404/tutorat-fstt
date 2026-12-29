// TUT-14 / TUT-47 : historique des inscriptions de l'utilisateur connecté
import { db } from '../models/db.js';
import { trouverSeance } from './seanceService.js';

export function historique(utilisateur) {
  // La table avis arrive au Sprint 3 : sans elle, aucune note n'est renvoyée.
  const avecAvis = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'avis'").get();
  const note = avecAvis ? '(SELECT a.note FROM avis a WHERE a.inscription_id = i.id)' : 'NULL';
  return db.prepare(`
    SELECT i.id, i.statut, i.date_inscription, i.seance_id, ${note} AS note
    FROM inscriptions i JOIN seances s ON s.id = i.seance_id
    WHERE i.etudiant_id = ? ORDER BY s.date_debut DESC, i.id DESC`).all(utilisateur.id)
    .map((i) => {
      const seance = trouverSeance(i.seance_id, utilisateur);
      return {
        id: i.id,
        statut: i.statut,
        dateInscription: i.date_inscription,
        note: i.note,
        seance,
        peutNoter: i.statut === 'ACTIVE' && seance.statut === 'TERMINEE' && i.note === null,
      };
    });
}
