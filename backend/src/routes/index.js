import { Router } from 'express';
import { exiger, identifier } from '../middlewares/auth.js';
import * as auth from '../controllers/authController.js';
import * as modules from '../controllers/moduleController.js';
import * as seances from '../controllers/seanceController.js';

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

api.use((_req, res) => res.status(404).json({ message: 'Route inconnue.', regle: null }));
