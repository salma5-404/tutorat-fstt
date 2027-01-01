// TUT-14 : historique - TUT-15 : déposer un avis (page reprise de la base de l'équipe)
import { useState } from 'react';
import { FaChalkboardTeacher, FaClock, FaStar } from 'react-icons/fa';
import { api } from '../api.js';
import { Badge, Champ, Etat, Etoiles, Lieu, Modale, Titre } from '../components/Elements.jsx';
import { Lien, heure, jourCourt, nomComplet, useApp, useChargement } from '../outils.jsx';

const FILTRES = {
  toutes: ['Toutes', () => true],
  actives: ['À venir', (i) => i.statut === 'ACTIVE' && ['PREVUE', 'COMPLETE'].includes(i.seance.statut)],
  terminees: ['Terminées', (i) => i.statut === 'ACTIVE' && i.seance.statut === 'TERMINEE'],
  annulees: ['Annulées', (i) => i.statut === 'ANNULEE' || i.seance.statut === 'ANNULEE'],
};

function FormulaireAvis({ inscription, fermer, reussi }) {
  const [note, setNote] = useState(0);
  const [commentaire, setCommentaire] = useState('');
  const [erreur, setErreur] = useState(null);
  const envoyer = async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/avis', { inscriptionId: inscription.id, note, commentaire });
      reussi();
    } catch (err) { setErreur(err); }
  };
  return (
    <Modale titre="Donner votre avis" fermer={fermer}>
      <form onSubmit={envoyer}>
        <p>{inscription.seance.titre}, avec {nomComplet(inscription.seance.tuteur)}</p>
        <fieldset className="notation">
          <legend>Note</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= note ? 'active' : ''}>
              <input type="radio" name="note" checked={note === n} onChange={() => setNote(n)} aria-label={`${n} sur 5`} /><FaStar />
            </label>
          ))}
        </fieldset>
        <Champ label="Commentaire" large>
          <textarea rows={4} required maxLength={600} value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
        </Champ>
        {erreur && <Etat erreur={erreur} />}
        <footer><button type="button" className="bouton contour" onClick={fermer}>Retour</button><button className="bouton">Publier l’avis</button></footer>
      </form>
    </Modale>
  );
}

export default function Historique() {
  const { notifier } = useApp();
  const { donnees, erreur, recharger } = useChargement('/inscriptions/me');
  const [filtre, setFiltre] = useState('toutes');
  const [aNoter, setANoter] = useState(null);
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
                  {i.note && <Etoiles note={i.note} />}
                  {i.peutNoter && <button type="button" className="bouton" onClick={() => setANoter(i)}><FaStar /> Laisser un avis</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {aNoter && (
        <FormulaireAvis inscription={aNoter} fermer={() => setANoter(null)}
          reussi={() => { setANoter(null); notifier('Merci, votre avis est publié.'); recharger(); }} />
      )}
    </>
  );
}
