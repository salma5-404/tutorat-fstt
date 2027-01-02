// TUT-15
import { avisTuteur, deposerAvis } from '../services/avisService.js';
import { identifiant } from '../services/erreurs.js';

export const deposer = (req, res) => res.status(201).json(deposerAvis(req.body ?? {}, req.utilisateur));
export const ficheTuteur = (req, res) => res.json(avisTuteur(identifiant(req.params.id)));
