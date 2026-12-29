// TUT-13 : annuler une séance ou la marquer terminée
import { useState } from 'react';
import { FaClock, FaEdit, FaFlagCheckered, FaTimesCircle, FaUsers } from 'react-icons/fa';
import { api } from '../api.js';
import { Badge, Confirmation, Etat, Lieu, Modale, Places, Titre } from '../components/Elements.jsx';
import { Lien, heure, jourCourt, useApp, useChargement } from '../outils.jsx';

function Inscrits({ seance, fermer }) {
  const { donnees, erreur } = useChargement(`/seances/${seance.id}/inscrits`);
  return (
    <Modale titre="Étudiants inscrits" fermer={fermer}>
      {!donnees ? <Etat erreur={erreur} /> : !donnees.length ? <p>Personne n’est encore inscrit.</p> : (
        <ul className="personnes">{donnees.map((e) => <li key={e.email}><b>{e.prenom} {e.nom}</b><span>{e.email}</span></li>)}</ul>
      )}
    </Modale>
  );
}

export default function MesSeances() {
  const { utilisateur, notifier } = useApp();
  const { donnees, erreur, recharger } = useChargement(`/seances?tuteur=${utilisateur.id}`);
  const [fenetre, setFenetre] = useState(null); // { type, seance }
  const fermer = () => setFenetre(null);
  const changer = (statut, message) => async () => {
    await api('PATCH', `/seances/${fenetre.seance.id}/statut`, { statut });
    notifier(message);
    recharger();
  };

  return (
    <>
      <Titre sous="Suivez les inscriptions et mettez vos séances à jour." action={<Lien vers="/seances/nouvelle" className="bouton">Proposer une séance</Lien>}>
        Mes séances
      </Titre>
      <div className="conteneur bloc">
        {!donnees ? <Etat erreur={erreur} /> : !donnees.length ? <Etat vide><p>Vous n’avez pas encore proposé de séance.</p></Etat> : (
          <ul className="rangees">
            {donnees.map((s) => {
              const ouverte = ['PREVUE', 'COMPLETE'].includes(s.statut);
              return (
                <li key={s.id} className="carte rangee">
                  <div>
                    <div className="ligne"><span className="module">{s.module.nom}</span><Badge statut={s.statut} /></div>
                    <h3><Lien vers={`/seances/${s.id}`}>{s.titre}</Lien></h3>
                    <p className="infos"><span><FaClock /> {jourCourt(s.dateDebut)}, {heure(s.dateDebut)}</span><Lieu seance={s} /></p>
                    <Places seance={s} />
                  </div>
                  <div className="actions">
                    <button type="button" className="bouton contour" onClick={() => setFenetre({ type: 'inscrits', seance: s })}><FaUsers /> Inscrits</button>
                    {ouverte && !s.commencee && (
                      <>
                        <Lien vers={`/seances/${s.id}/modifier`} className="bouton contour"><FaEdit /> Modifier</Lien>
                        <button type="button" className="bouton contour rouge" onClick={() => setFenetre({ type: 'annuler', seance: s })}><FaTimesCircle /> Annuler</button>
                      </>
                    )}
                    {ouverte && s.commencee && (
                      <button type="button" className="bouton" onClick={() => setFenetre({ type: 'terminer', seance: s })}><FaFlagCheckered /> Marquer terminée</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {fenetre?.type === 'inscrits' && <Inscrits seance={fenetre.seance} fermer={fermer} />}
      {fenetre?.type === 'annuler' && (
        <Confirmation titre="Annuler la séance ?" texte="Les inscrits la verront comme annulée. Cette action est définitive."
          bouton="Annuler la séance" fermer={fermer} action={changer('ANNULEE', 'La séance est annulée.')} />
      )}
      {fenetre?.type === 'terminer' && (
        <Confirmation titre="Marquer la séance terminée ?" texte="Les inscrits pourront donner leur avis. Cette action est définitive."
          bouton="Marquer terminée" fermer={fermer} action={changer('TERMINEE', 'La séance est terminée.')} />
      )}
    </>
  );
}
