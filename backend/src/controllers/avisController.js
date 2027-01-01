// TUT-15
import { deposerAvis } from '../services/avisService.js';

export const deposer = (req, res) => res.status(201).json(deposerAvis(req.body ?? {}, req.utilisateur));
