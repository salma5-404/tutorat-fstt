// RO2 : vérification du jeton JWT et du rôle
import { lireJeton } from '../services/authService.js';
import { ErreurMetier } from '../services/erreurs.js';

/** Lit le jeton s'il est présent ; un visiteur sans jeton continue avec req.utilisateur = null. */
export async function identifier(req, _res, next) {
  req.utilisateur = null;
  const entete = req.get('authorization') ?? '';
  if (entete.startsWith('Bearer ')) {
    req.utilisateur = await lireJeton(entete.slice(7)).catch(() => null);
    if (!req.utilisateur) throw new ErreurMetier(401, 'Votre session a expiré. Reconnectez-vous.', 'RO2');
  }
  next();
}

/** exiger() : connecté. exiger('ADMIN') : connecté avec l'un des rôles donnés. */
export const exiger = (...roles) => (req, _res, next) => {
  if (!req.utilisateur) throw new ErreurMetier(401, 'Connectez-vous pour continuer.', 'RO2');
  if (roles.length && !roles.includes(req.utilisateur.role)) {
    throw new ErreurMetier(403, "Votre rôle ne permet pas cette action.", 'RO2');
  }
  next();
};
