import { desinscrire } from '../services/inscriptionService.js';
import { identifiant } from '../services/erreurs.js';

export const annuler = (req, res) => res.json(desinscrire(identifiant(req.params.id), req.utilisateur));
