import * as seances from '../services/seanceService.js';
import { inscrire } from '../services/inscriptionService.js';
import { identifiant } from '../services/erreurs.js';

export const lister = (req, res) => res.json(seances.listerSeances(req.query, req.utilisateur));
export const detail = (req, res) => res.json(seances.trouverSeance(identifiant(req.params.id), req.utilisateur));
export const creer = (req, res) => res.status(201).json(seances.creerSeance(req.body ?? {}, req.utilisateur));
export const modifier = (req, res) => res.json(seances.modifierSeance(identifiant(req.params.id), req.body ?? {}, req.utilisateur));
export const inscription = (req, res) => res.status(201).json(inscrire(identifiant(req.params.id), req.utilisateur));
