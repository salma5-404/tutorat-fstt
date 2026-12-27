import { useEffect, useRef, useState } from 'react';
import { FaCalendarAlt, FaChalkboardTeacher, FaClock, FaMapMarkerAlt, FaStar, FaTimes, FaVideo } from 'react-icons/fa';
import { Lien, STATUTS, heure, jourNumero, moisCourt, nombre, nomComplet, pluriel } from '../outils.jsx';

export const Badge = ({ statut }) => <span className={`badge badge-${statut.toLowerCase()}`}>{STATUTS[statut]}</span>;

export function Titre({ children, sous, action }) {
  return (
    <div className="bandeau-page">
      <div className="conteneur">
        <div>
          <h1>{children}</h1>
          {sous && <p>{sous}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function Etat({ erreur, vide, children }) {
  if (erreur) return <p className="message erreur" role="alert">{erreur.message}</p>;
  if (vide) return <div className="vide">{children}</div>;
  return <p className="chargement" role="status">Chargement…</p>;
}

export const Etoiles = ({ note }) => (
  <span className="etoiles" role="img" aria-label={`${note} sur 5`}>
    {[1, 2, 3, 4, 5].map((n) => <FaStar key={n} className={n <= Math.round(note) ? 'pleine' : ''} />)}
  </span>
);

export const Moyenne = ({ valeur }) =>
  valeur == null ? <span className="discret">Pas encore d’avis</span> : <span className="moyenne"><FaStar /> {nombre(valeur)}</span>;

export function Lieu({ seance }) {
  return seance.mode === 'PRESENTIEL'
    ? <span><FaMapMarkerAlt /> {seance.salle}</span>
    : <span><FaVideo /> En ligne</span>;
}

export function Places({ seance }) {
  const { placesMax, nbInscrits, placesRestantes, statut } = seance;
  const ouverte = statut === 'PREVUE' || statut === 'COMPLETE';
  return (
    <div className="places">
      <div className="jauge" aria-hidden="true"><i style={{ width: `${(nbInscrits / placesMax) * 100}%` }} /></div>
      <span>{!ouverte ? pluriel(nbInscrits, 'inscrit') : placesRestantes ? `${pluriel(placesRestantes, 'place')} sur ${placesMax}` : 'Aucune place libre'}</span>
    </div>
  );
}

export function CarteSeance({ seance }) {
  return (
    <article className="carte seance">
      <div className="date-bloc" aria-hidden="true">
        <b>{jourNumero(seance.dateDebut)}</b>
        <span>{moisCourt(seance.dateDebut)}</span>
      </div>
      <div className="seance-corps">
        <div className="ligne">
          <span className="module">{seance.module.nom}</span>
          <Badge statut={seance.statut} />
        </div>
        <h3>{seance.titre}</h3>
        <p className="infos">
          <span><FaClock /> {heure(seance.dateDebut)} à {heure(seance.dateFin)}</span>
          <Lieu seance={seance} />
          <span><FaChalkboardTeacher /> {nomComplet(seance.tuteur)}</span>
        </p>
        <Places seance={seance} />
        {seance.lienVisio && <a href={seance.lienVisio} target="_blank" rel="noreferrer">Rejoindre en ligne</a>}
      </div>
    </article>
  );
}

/** Fenêtre modale basée sur <dialog> : le focus et la touche Échap sont gérés par le navigateur. */
export function Modale({ titre, fermer, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); fermer(); }} aria-label={titre}>
      <header>
        <h2>{titre}</h2>
        <button type="button" className="icone" onClick={fermer} aria-label="Fermer"><FaTimes /></button>
      </header>
      {children}
    </dialog>
  );
}

export function Confirmation({ titre, texte, bouton, action, fermer }) {
  const [erreur, setErreur] = useState(null);
  const [occupe, setOccupe] = useState(false);
  const valider = async () => {
    setOccupe(true);
    try { await action(); fermer(); } catch (e) { setErreur(e); setOccupe(false); }
  };
  return (
    <Modale titre={titre} fermer={fermer}>
      <p>{texte}</p>
      {erreur && <Etat erreur={erreur} />}
      <footer>
        <button type="button" className="bouton contour" onClick={fermer}>Retour</button>
        <button type="button" className="bouton danger" disabled={occupe} onClick={valider}>{bouton}</button>
      </footer>
    </Modale>
  );
}

export const Champ = ({ label, aide, children, large }) => (
  <label className={`champ${large ? ' large' : ''}`}>
    <span>{label}</span>
    {children}
    {aide && <small>{aide}</small>}
  </label>
);

export function ListeAvis({ avis }) {
  return (
    <ul className="avis">
      {avis.map((a) => (
        <li key={a.id}>
          <div className="ligne"><b>{a.auteur}</b><Etoiles note={a.note} /></div>
          <p>{a.commentaire}</p>
          <small><FaCalendarAlt /> {a.seance} · {a.module}</small>
        </li>
      ))}
    </ul>
  );
}
