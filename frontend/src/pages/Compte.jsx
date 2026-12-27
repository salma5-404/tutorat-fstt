// TUT-6 : créer un compte - TUT-7 : se connecter
import { useState } from 'react';
import { FaChalkboardTeacher, FaUserGraduate } from 'react-icons/fa';
import { api } from '../api.js';
import { Champ, Etat } from '../components/Elements.jsx';
import { Lien, naviguer, useApp } from '../outils.jsx';

const ACCUEIL = { ETUDIANT: '/seances', TUTEUR: '/seances', ADMIN: '/admin/modules' };

export default function Compte({ creation }) {
  const { connecter } = useApp();
  const [erreur, setErreur] = useState(null);
  const [occupe, setOccupe] = useState(false);

  const envoyer = async (e) => {
    e.preventDefault();
    setOccupe(true);
    setErreur(null);
    try {
      const session = await api('POST', creation ? '/auth/register' : '/auth/login', Object.fromEntries(new FormData(e.target)));
      connecter(session);
      const suite = new URLSearchParams(location.search).get('suite');
      naviguer(suite?.startsWith('/seances') ? suite : ACCUEIL[session.utilisateur.role]);
    } catch (err) {
      setErreur(err);
      setOccupe(false);
    }
  };

  return (
    <div className="conteneur bloc etroit">
      <form className="panneau formulaire" onSubmit={envoyer}>
        <h1>{creation ? 'Créer un compte' : 'Connexion'}</h1>
        {creation && (
          <>
            <fieldset className="choix">
              <legend>Je suis</legend>
              <label><input type="radio" name="role" value="ETUDIANT" defaultChecked /><span><FaUserGraduate /> Étudiant</span></label>
              <label><input type="radio" name="role" value="TUTEUR" /><span><FaChalkboardTeacher /> Tuteur</span></label>
            </fieldset>
            <Champ label="Prénom"><input name="prenom" required maxLength={60} autoComplete="given-name" /></Champ>
            <Champ label="Nom"><input name="nom" required maxLength={60} autoComplete="family-name" /></Champ>
          </>
        )}
        <Champ label="E-mail" large><input name="email" type="email" required autoComplete="email" /></Champ>
        <Champ label="Mot de passe" large aide={creation && '8 caractères minimum'}>
          <input name="motDePasse" type="password" required minLength={creation ? 8 : undefined} autoComplete={creation ? 'new-password' : 'current-password'} />
        </Champ>
        {erreur && <Etat erreur={erreur} />}
        <button className="bouton plein" disabled={occupe}>{creation ? 'Créer mon compte' : 'Se connecter'}</button>
        <p className="large centre">
          {creation ? <>Déjà inscrit ? <Lien vers={`/connexion${location.search}`}>Se connecter</Lien></>
            : <>Pas encore de compte ? <Lien vers={`/inscription${location.search}`}>Créer un compte</Lien></>}
        </p>
      </form>
    </div>
  );
}
