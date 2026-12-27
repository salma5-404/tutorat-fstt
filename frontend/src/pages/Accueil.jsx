import { useState } from 'react';
import { FaArrowRight, FaSearch } from 'react-icons/fa';
import { CarteSeance, Etat } from '../components/Elements.jsx';
import { Lien, naviguer, useApp, useChargement } from '../outils.jsx';

export default function Accueil() {
  const { utilisateur } = useApp();
  const seances = useChargement('/seances?aVenir=1&statut=PREVUE');
  const modules = useChargement('/modules');
  const [q, setQ] = useState('');

  return (
    <>
      <section className="heros">
        <div className="conteneur">
          <div className="panneau">
            <h1>Trouvez de l’aide pour vos modules</h1>
            <p>Des étudiants de la FSTT animent des séances de tutorat, en salle ou en ligne.</p>
            <form role="search" onSubmit={(e) => { e.preventDefault(); naviguer(`/seances?q=${encodeURIComponent(q)}`); }}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Module, sujet ou tuteur" aria-label="Rechercher une séance" />
              <button className="bouton"><FaSearch /> Rechercher</button>
            </form>
          </div>
        </div>
      </section>

      <section className="conteneur bloc">
        <div className="entete-section">
          <h2>Prochaines séances</h2>
          <Lien vers="/seances" className="suite">Toutes les séances <FaArrowRight /></Lien>
        </div>
        {!seances.donnees ? <Etat erreur={seances.erreur} />
          : !seances.donnees.length ? <Etat vide>Aucune séance n’est prévue pour le moment.</Etat>
          : <div className="grille">{seances.donnees.slice(0, 6).map((s) => <CarteSeance key={s.id} seance={s} />)}</div>}
      </section>

      <section className="section-bleue">
        <div className="conteneur bloc">
          <h2>Modules proposés</h2>
          <div className="grille modules">
            {modules.donnees?.map((m) => (
              <Lien key={m.id} vers={`/seances?module=${m.id}`} className="carte-module">
                <b>{m.nom}</b>
                <span>{m.description}</span>
              </Lien>
            ))}
          </div>
        </div>
      </section>

      {!utilisateur && (
        <section className="conteneur bloc appel">
          <p><b>Vous maîtrisez un module ?</b> Créez un compte tuteur et proposez votre première séance.</p>
          <Lien vers="/inscription" className="bouton">Devenir tuteur</Lien>
        </section>
      )}
    </>
  );
}
