import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, jeton } from './api.js';
import { Contexte, Lien, naviguer, useAdresse } from './outils.jsx';
import Gabarit from './components/Gabarit.jsx';
import Accueil from './pages/Accueil.jsx';
import Compte from './pages/Compte.jsx';
import Catalogue from './pages/Catalogue.jsx';
import FormulaireSeance from './pages/FormulaireSeance.jsx';
import DetailSeance from './pages/DetailSeance.jsx';
import MesSeances from './pages/MesSeances.jsx';
import { GestionModules } from './pages/Admin.jsx';
import './style.css';
import Historique from './pages/Historique.jsx';

// [adresse, page, rôles autorisés (absent = page publique)]
const ROUTES = [
  [/^\/$/, () => <Accueil />],
  [/^\/connexion$/, () => <Compte key="connexion" />],
  [/^\/inscription$/, () => <Compte key="inscription" creation />],
  [/^\/seances$/, (_, recherche) => <Catalogue recherche={recherche} />],
  [/^\/seances\/nouvelle$/, () => <FormulaireSeance key="nouvelle" />, ['TUTEUR']],
  [/^\/seances\/(\d+)$/, (id) => <DetailSeance key={id} id={id} />],
  [/^\/seances\/(\d+)\/modifier$/, (id) => <FormulaireSeance key={id} id={id} />, ['TUTEUR']],
  [/^\/mes-seances$/, () => <MesSeances />, ['TUTEUR']],
  [/^\/historique$/, () => <Historique />, ['ETUDIANT', 'TUTEUR']],
  [/^\/admin\/modules$/, () => <GestionModules />, ['ADMIN']],
];

function Page({ chemin, recherche, utilisateur }) {
  for (const [motif, rendu, roles] of ROUTES) {
    const m = chemin.match(motif);
    if (!m) continue;
    if (roles && !utilisateur) return <Compte key="connexion" />;
    if (roles && !roles.includes(utilisateur.role)) return <div className="conteneur bloc vide"><p>Votre rôle ne donne pas accès à cette page.</p></div>;
    return rendu(m[1], recherche);
  }
  return <div className="conteneur bloc vide"><h1>Page introuvable</h1><Lien vers="/" className="bouton">Retour à l’accueil</Lien></div>;
}

function App() {
  const [chemin, recherche = ''] = useAdresse().split('?');
  const [utilisateur, setUtilisateur] = useState(undefined); // undefined : session en cours de lecture
  const [notification, setNotification] = useState(null);
  const minuterie = useRef();

  const notifier = useCallback((texte, type = 'succes') => {
    clearTimeout(minuterie.current);
    setNotification({ texte, type });
    minuterie.current = setTimeout(() => setNotification(null), 5000);
  }, []);
  const connecter = useCallback((s) => { jeton.ecrire(s.jeton); setUtilisateur(s.utilisateur); }, []);
  const deconnecter = useCallback(() => { jeton.ecrire(null); setUtilisateur(null); naviguer('/'); }, []);

  useEffect(() => {
    const expirer = () => { jeton.ecrire(null); setUtilisateur(null); };
    window.addEventListener('session-expiree', expirer);
    if (jeton.lire()) api('GET', '/auth/me').then(setUtilisateur, () => setUtilisateur(null));
    else setUtilisateur(null);
    return () => window.removeEventListener('session-expiree', expirer);
  }, []);

  const valeur = useMemo(() => ({ utilisateur, connecter, deconnecter, notifier }), [utilisateur, connecter, deconnecter, notifier]);
  if (utilisateur === undefined) return null;
  return (
    <Contexte value={valeur}>
      <Gabarit chemin={chemin}><Page chemin={chemin} recherche={recherche} utilisateur={utilisateur} /></Gabarit>
      <div className="notifications" role="status">{notification && <p className={notification.type}>{notification.texte}</p>}</div>
    </Contexte>
  );
}

createRoot(document.getElementById('root')).render(<App />);