// Contexte utilisateur, routeur et fonctions de format partagés par toutes les pages
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

export const Contexte = createContext(null);
export const useApp = () => useContext(Contexte);

export function naviguer(url) {
  history.pushState(null, '', url);
  window.dispatchEvent(new Event('popstate'));
  window.scrollTo(0, 0);
}

export function useAdresse() {
  const lire = () => location.pathname + location.search;
  const [adresse, setAdresse] = useState(lire);
  useEffect(() => {
    const suivre = () => setAdresse(lire());
    window.addEventListener('popstate', suivre);
    return () => window.removeEventListener('popstate', suivre);
  }, []);
  return adresse;
}

export function Lien({ vers, children, onClick, ...reste }) {
  return (
    <a
      href={vers}
      {...reste}
      onClick={(e) => {
        onClick?.(e);
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
        e.preventDefault();
        naviguer(vers);
      }}
    >
      {children}
    </a>
  );
}

/** Charge une ressource de l'API : { donnees, erreur, recharger }. */
export function useChargement(url) {
  const [etat, setEtat] = useState({ donnees: null, erreur: null });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let actuel = true;
    api('GET', url).then(
      (donnees) => actuel && setEtat({ donnees, erreur: null }),
      (erreur) => actuel && setEtat({ donnees: null, erreur }),
    );
    return () => { actuel = false; };
  }, [url, version]);
  return { ...etat, recharger: useCallback(() => setVersion((v) => v + 1), []) };
}

const format = (options) => {
  const f = new Intl.DateTimeFormat('fr-FR', options);
  return (d) => f.format(new Date(d));
};
export const jourLong = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const jourCourt = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const jourNumero = format({ day: '2-digit' });
export const moisCourt = format({ month: 'short' });
export const heure = (d) => d.slice(11, 16).replace(':', 'h');
export const nomComplet = (p) => `${p.prenom} ${p.nom}`;
export const nombre = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1 });
export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export const STATUTS = { PREVUE: 'Prévue', COMPLETE: 'Complète', TERMINEE: 'Terminée', ANNULEE: 'Annulée' };
export const ROLES = { ETUDIANT: 'Étudiant', TUTEUR: 'Tuteur', ADMIN: 'Administrateur' };
