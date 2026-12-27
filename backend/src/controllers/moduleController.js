import * as modules from '../services/moduleService.js';
import { identifiant } from '../services/erreurs.js';

export const lister = (req, res) =>
  res.json(modules.listerModules({ inclureArchives: req.query.tous === '1' && req.utilisateur?.role === 'ADMIN' }));
export const creer = (req, res) => res.status(201).json(modules.creerModule(req.body ?? {}));
export const modifier = (req, res) => res.json(modules.modifierModule(identifiant(req.params.id), req.body ?? {}));
export const activer = (req, res) => res.json(modules.changerActivation(identifiant(req.params.id), req.body?.actif === true));
export const retirer = (req, res) => res.json(modules.retirerModule(identifiant(req.params.id)));
