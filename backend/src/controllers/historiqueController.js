// TUT-47
import { historique } from '../services/historiqueService.js';

export const mesInscriptions = (req, res) => res.json(historique(req.utilisateur));
