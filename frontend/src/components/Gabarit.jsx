import { useEffect, useState } from 'react';
import { FaAngleDoubleRight, FaBars, FaBookReader, FaSignInAlt, FaSignOutAlt, FaTimes, FaUser, FaUserPlus } from 'react-icons/fa';
import { api } from '../api.js';
import { Lien, ROLES, heure, jourCourt, nomComplet, useApp } from '../outils.jsx';

const MENUS = {
  VISITEUR: [],
  ETUDIANT: [['/historique', 'Mon historique']],
  TUTEUR: [['/mes-seances', 'Mes séances'], ['/seances/nouvelle', 'Proposer une séance'], ['/historique', 'Mon historique']],
  ADMIN: [['/admin/modules', 'Modules']],
};

function Annonces() {
  const [seances, setSeances] = useState([]);
  useEffect(() => { api('GET', '/seances?aVenir=1&statut=PREVUE').then((s) => setSeances(s.slice(0, 6)), () => {}); }, []);
  if (!seances.length) return null;
  const liste = (cache) => (
    <div className="defile" aria-hidden={cache || undefined}>
      {seances.map((s) => (
        <Lien key={s.id} vers="/seances" tabIndex={cache ? -1 : undefined}>
          {s.titre} – {jourCourt(s.dateDebut)}, {heure(s.dateDebut)}
        </Lien>
      ))}
    </div>
  );
  return (
    <div className="annonces">
      <b>Prochaines séances</b>
      <div className="piste">{liste(false)}{liste(true)}</div>
    </div>
  );
}

export default function Gabarit({ chemin, children }) {
  const { utilisateur, deconnecter } = useApp();
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => setOuvert(false), [chemin]);
  const liens = [['/', 'Accueil'], ['/seances', 'Séances'], ...MENUS[utilisateur?.role ?? 'VISITEUR']];

  return (
    <>
      <a className="evitement" href="#contenu">Aller au contenu</a>
      <div className="barre-haute">
        <span className="barre-texte">Projet étudiant · Méthode Agile Scrum</span>
        <div className="biseau">
          {utilisateur ? (
            <>
              <span><FaUser /> {nomComplet(utilisateur)} <em>({ROLES[utilisateur.role]})</em></span>
              <button type="button" onClick={deconnecter}><FaSignOutAlt /> Déconnexion</button>
            </>
          ) : (
            <>
              <Lien vers="/connexion"><FaSignInAlt /> Connexion</Lien>
              <Lien vers="/inscription"><FaUserPlus /> Créer un compte</Lien>
            </>
          )}
        </div>
      </div>

      <header className="entete">
        <div className="conteneur marque">
          <img className="logo-ecole" src="/images/logo-fst.png" alt="Faculté des Sciences et Techniques de Tanger" />
          <Lien vers="/" className="logo">
            <span className="logo-signe"><FaBookReader /></span>
            <span><b>Tutorat FSTT</b><small>L’entraide entre étudiants</small></span>
          </Lien>
          <img className="logo-ecole" src="/images/logo-uae.png" alt="Université Abdelmalek Essaâdi" />
          <button type="button" className="burger" aria-expanded={ouvert} aria-controls="menu" aria-label="Menu" onClick={() => setOuvert(!ouvert)}>
            {ouvert ? <FaTimes /> : <FaBars />}
          </button>
        </div>
        <nav id="menu" className={ouvert ? 'ouvert' : ''} aria-label="Menu principal">
          <div className="conteneur">
            {liens.map(([vers, nom]) => (
              <Lien key={vers} vers={vers} aria-current={chemin === vers ? 'page' : undefined}>{nom}</Lien>
            ))}
          </div>
        </nav>
      </header>
      <Annonces />

      <main id="contenu">{children}</main>

      <footer className="pied">
        <div className="conteneur">
          <div>
            <h2>Tutorat FSTT</h2>
            <p>Proposer, consulter des séances de tutorat, en salle ou en ligne.</p>
          </div>
          <div>
            <h2>Navigation</h2>
            <ul>
              {liens.slice(0, 2).map(([vers, nom]) => <li key={vers}><FaAngleDoubleRight /><Lien vers={vers}>{nom}</Lien></li>)}
            </ul>
          </div>
          <div>
            <h2>À propos</h2>
            <p>Application réalisée par des étudiantes dans le cadre du module Méthode Agile Scrum. Ce n’est pas un site officiel de la faculté.</p>
          </div>
        </div>
        <p className="mentions">Tutorat FSTT · Projet étudiant 2026-2027</p>
      </footer>
    </>
  );
}
