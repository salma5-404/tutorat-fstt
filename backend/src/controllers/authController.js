import * as auth from '../services/authService.js';

export const inscription = async (req, res) => res.status(201).json(await auth.inscrireCompte(req.body ?? {}));
export const connexion = async (req, res) => res.json(await auth.connecter(req.body ?? {}));
export const moi = (req, res) => res.json(req.utilisateur);
