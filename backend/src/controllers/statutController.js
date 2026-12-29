// TUT-13
import { changerStatut } from '../services/statutService.js';
import { identifiant } from '../services/erreurs.js';

export const statut = (req, res) => res.json(changerStatut(identifiant(req.params.id), req.body?.statut, req.utilisateur));
