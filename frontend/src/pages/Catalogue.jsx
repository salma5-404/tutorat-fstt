// TUT-10 : consulter et filtrer les séances
import { useEffect, useState } from 'react';
import { CarteSeance, Champ, Etat, Titre } from '../components/Elements.jsx';
import { Lien, STATUTS, pluriel, useApp, useChargement } from '../outils.jsx';

const VIDE = { q: '', module: '', mode: '', statut: '', date: '', passees: '' };

export default function Catalogue({ recherche }) {
  const { utilisateur } = useApp();
  const depuisAdresse = () => ({ ...VIDE, ...Object.fromEntries(new URLSearchParams(recherche)) });
  const [filtres, setFiltres] = useState(depuisAdresse);
  useEffect(() => setFiltres(depuisAdresse()), [recherche]);
  const modules = useChargement('/modules');

  const { passees, ...criteres } = filtres;
  const params = new URLSearchParams(Object.entries(criteres).filter(([, v]) => v));
  if (!passees) params.set('aVenir', '1');
  const { donnees, erreur } = useChargement(`/seances?${params}`);
  const champ = (nom) => ({ value: filtres[nom], onChange: (e) => setFiltres({ ...filtres, [nom]: e.target.value }) });
  const filtre = Object.values(filtres).some(Boolean);

  return (
    <>
      <Titre
        sous="Filtrez par module, mode, statut ou date."
        action={utilisateur?.role === 'TUTEUR' && <Lien vers="/seances/nouvelle" className="bouton">Proposer une séance</Lien>}
      >
        Séances de tutorat
      </Titre>
      <div className="conteneur bloc">
        <form className="filtres" onSubmit={(e) => e.preventDefault()}>
          <Champ label="Recherche"><input type="search" placeholder="Sujet ou tuteur" {...champ('q')} /></Champ>
          <Champ label="Module">
            <select {...champ('module')}>
              <option value="">Tous</option>
              {modules.donnees?.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
            </select>
          </Champ>
          <Champ label="Mode">
            <select {...champ('mode')}>
              <option value="">Tous</option><option value="PRESENTIEL">Présentiel</option><option value="EN_LIGNE">En ligne</option>
            </select>
          </Champ>
          <Champ label="Statut">
            <select {...champ('statut')}>
              <option value="">Tous</option>
              {Object.entries(STATUTS).map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
            </select>
          </Champ>
          <Champ label="Date"><input type="date" {...champ('date')} /></Champ>
          <label className="case">
            <input type="checkbox" checked={!!passees} onChange={(e) => setFiltres({ ...filtres, passees: e.target.checked ? '1' : '' })} />
            Inclure les séances passées
          </label>
          {filtre && <button type="button" className="lien" onClick={() => setFiltres(VIDE)}>Effacer les filtres</button>}
        </form>
        {!donnees ? <Etat erreur={erreur} /> : !donnees.length ? (
          <Etat vide><p>Aucune séance ne correspond à ces filtres.</p></Etat>
        ) : (
          <>
            <p className="discret" role="status">{pluriel(donnees.length, 'séance')}</p>
            <div className="grille">{donnees.map((s) => <CarteSeance key={s.id} seance={s} />)}</div>
          </>
        )}
      </div>
    </>
  );
}
