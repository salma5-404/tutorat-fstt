// TUT-14 : historique des inscriptions (page reprise de la base de l'équipe)
import { useState } from 'react';
import { FaChalkboardTeacher, FaClock } from 'react-icons/fa';
import { Badge, Etat, Lieu, Titre } from '../components/Elements.jsx';
import { Lien, heure, jourCourt, nomComplet, useChargement } from '../outils.jsx';

const FILTRES = {
  toutes: ['Toutes', () => true],
  actives: ['À venir', (i) => i.statut === 'ACTIVE' && ['PREVUE', 'COMPLETE'].includes(i.seance.statut)],
  terminees: ['Terminées', (i) => i.statut === 'ACTIVE' && i.seance.statut === 'TERMINEE'],
  annulees: ['Annulées', (i) => i.statut === 'ANNULEE' || i.seance.statut === 'ANNULEE'],
};

export default function Historique() {
  const { donnees, erreur } = useChargement('/inscriptions/me');
  const [filtre, setFiltre] = useState('toutes');
  const lignes = donnees?.filter(FILTRES[filtre][1]);

  return (
    <>
      <Titre sous="Vos séances à venir, terminées et annulées.">Mes inscriptions</Titre>
      <div className="conteneur bloc">
        <div className="onglets">
          {Object.entries(FILTRES).map(([cle, [nom, test]]) => (
            <button key={cle} type="button" aria-pressed={filtre === cle} onClick={() => setFiltre(cle)}>
              {nom} {donnees && <span>{donnees.filter(test).length}</span>}
            </button>
          ))}
        </div>
        {!lignes ? <Etat erreur={erreur} /> : !lignes.length ? (
          <Etat vide><p>Aucune inscription ici.</p><Lien vers="/seances" className="bouton">Trouver une séance</Lien></Etat>
        ) : (
          <ul className="rangees">
            {lignes.map((i) => (
              <li key={i.id} className="carte rangee">
                <div>
                  <div className="ligne"><span className="module">{i.seance.module.nom}</span><Badge statut={i.seance.statut} /></div>
                  <h3><Lien vers={`/seances/${i.seance.id}`}>{i.seance.titre}</Lien></h3>
                  <p className="infos">
                    <span><FaClock /> {jourCourt(i.seance.dateDebut)}, {heure(i.seance.dateDebut)}</span>
                    <Lieu seance={i.seance} />
                    <span><FaChalkboardTeacher /> {nomComplet(i.seance.tuteur)}</span>
                  </p>
                </div>
                <div className="actions">
                  <span className={`etat-inscription ${i.statut.toLowerCase()}`}>{i.statut === 'ACTIVE' ? 'Inscription active' : 'Inscription annulée'}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
