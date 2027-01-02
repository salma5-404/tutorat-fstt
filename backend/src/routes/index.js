import { Router } from 'express';
import { exiger, identifier } from '../middlewares/auth.js';
import * as auth from '../controllers/authController.js';
import * as modules from '../controllers/moduleController.js';
import * as seances from '../controllers/seanceController.js';
import * as inscriptions from '../controllers/inscriptionController.js';
import * as statuts from '../controllers/statutController.js';
import * as historiques from '../controllers/historiqueController.js';
import * as avis from '../controllers/avisController.js';
import * as tableauDeBord from '../controllers/adminStatsController.js';

export const api = Router();
api.use(identifier);

// TUT-1 : utilisateurs et authentification
api.post('/auth/register', auth.inscription);
api.post('/auth/login', auth.connexion);
api.get('/auth/me', exiger(), auth.moi);

// TUT-2 : modules et séances
api.get('/modules', modules.lister);
api.post('/modules', exiger('ADMIN'), modules.creer);
api.put('/modules/:id', exiger('ADMIN'), modules.modifier);
api.patch('/modules/:id/actif', exiger('ADMIN'), modules.activer);
api.delete('/modules/:id', exiger('ADMIN'), modules.retirer);
api.get('/seances', seances.lister);
api.get('/seances/:id', seances.detail);
api.post('/seances', exiger('TUTEUR'), seances.creer);
api.put('/seances/:id', exiger('TUTEUR'), seances.modifier);

// TUT-3 : inscriptions (un tuteur peut suivre la séance d'un autre tuteur)
api.post('/seances/:id/inscriptions', exiger('ETUDIANT', 'TUTEUR'), seances.inscription);
api.delete('/inscriptions/:id', exiger('ETUDIANT', 'TUTEUR'), inscriptions.annuler);

api.patch('/seances/:id/statut', exiger('TUTEUR'), statuts.statut);

api.get('/inscriptions/me', exiger('ETUDIANT', 'TUTEUR'), historiques.mesInscriptions);

// TUT-4 : avis et évaluations
api.post('/avis', exiger('ETUDIANT', 'TUTEUR'), avis.deposer);
api.get('/tuteurs/:id/avis', avis.ficheTuteur);

api.get('/admin/stats', exiger('ADMIN'), tableauDeBord.stats);

api.use((_req, res) => res.status(404).json({ message: 'Route inconnue.', regle: null }));
