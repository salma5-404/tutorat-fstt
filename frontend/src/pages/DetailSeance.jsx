// TUT-11 : s'inscrire - TUT-12 : se désinscrire
import { useState } from 'react';
import { FaCalendarAlt, FaChalkboardTeacher, FaClock, FaExternalLinkAlt } from 'react-icons/fa';
import { api } from '../api.js';
import { Badge, Confirmation, Etat, Lieu, Moyenne, Places, Titre } from '../components/Elements.jsx';
import { Lien, heure, jourLong, nomComplet, useApp, useChargement } from '../outils.jsx';

export default function DetailSeance({ id }) {
  const { utilisateur, notifier } = useApp();
  const { donnees: s, erreur, recharger } = useChargement(`/seances/${id}`);
  const [occupe, setOccupe] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  if (!s) return <div className="conteneur bloc"><Etat erreur={erreur} /></div>;

  const inscrire = async () => {
    setOccupe(true);
    try {
      await api('POST', `/seances/${id}/inscriptions`);
      notifier('Votre place est réservée.');
    } catch (e) {
      notifier(e.message, 'erreur');
    }
    recharger();
    setOccupe(false);
  };
  const ouverte = ['PREVUE', 'COMPLETE'].includes(s.statut) && !s.commencee;

  let action;
  if (utilisateur?.id === s.tuteur.id) {
    action = <><p>Vous animez cette séance.</p><Lien vers="/mes-seances" className="bouton plein">Gérer mes séances</Lien></>;
  } else if (utilisateur?.role === 'ADMIN') {
    action = <p className="discret">L’inscription est réservée aux étudiants et aux tuteurs.</p>;
  } else if (s.monInscriptionId) {
    action = (
      <>
        <p className="message succes">Vous êtes inscrit à cette séance.</p>
        {ouverte && <button type="button" className="bouton contour plein" onClick={() => setConfirmer(true)}>Se désinscrire</button>}
      </>
    );
  } else if (!ouverte) {
    action = <button type="button" className="bouton plein" disabled>{s.statut === 'ANNULEE' ? 'Séance annulée' : 'Inscriptions fermées'}</button>;
  } else if (s.statut === 'COMPLETE') {
    action = <button type="button" className="bouton plein" disabled>Séance complète</button>;
  } else if (!utilisateur) {
    action = <Lien vers={`/connexion?suite=/seances/${id}`} className="bouton plein">Se connecter pour s’inscrire</Lien>;
  } else {
    action = <button type="button" className="bouton plein" disabled={occupe} onClick={inscrire}>S’inscrire</button>;
  }

  return (
    <>
      <Titre sous={s.module.nom}>{s.titre}</Titre>
      <div className="conteneur bloc deux-colonnes">
        <section>
          <Badge statut={s.statut} />
          <ul className="details">
            <li><FaCalendarAlt /> {jourLong(s.dateDebut)}</li>
            <li><FaClock /> {heure(s.dateDebut)} à {heure(s.dateFin)}</li>
            <li><Lieu seance={s} />{s.lienVisio && <a href={s.lienVisio} target="_blank" rel="noreferrer">Rejoindre <FaExternalLinkAlt /></a>}
              {s.mode === 'EN_LIGNE' && !s.lienVisio && <span className="discret">(lien visible après connexion)</span>}</li>
          </ul>
          {s.description && <><h2>Au programme</h2><p className="prose">{s.description}</p></>}
          <h2>Tuteur</h2>
          <p className="infos">
            <span><FaChalkboardTeacher /> <Lien vers={`/tuteurs/${s.tuteur.id}`}>{nomComplet(s.tuteur)}</Lien></span>
            <Moyenne valeur={s.tuteur.moyenne} />
          </p>
          <p><Lien vers={`/modules/${s.module.id}`}>Voir les avis sur le module {s.module.nom}</Lien></p>
        </section>
        <aside className="panneau">
          <h2>Inscription</h2>
          <Places seance={s} />
          {action}
        </aside>
      </div>
      {confirmer && (
        <Confirmation
          titre="Se désinscrire ?" bouton="Se désinscrire" fermer={() => setConfirmer(false)}
          texte="Votre place sera proposée à un autre étudiant."
          action={async () => { await api('DELETE', `/inscriptions/${s.monInscriptionId}`); notifier('Votre place est libérée.'); recharger(); }}
        />
      )}
    </>
  );
}
