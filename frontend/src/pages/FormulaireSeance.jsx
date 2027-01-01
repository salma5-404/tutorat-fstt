// TUT-9 : créer une séance - TUT-17 : modifier une séance
import { useState } from 'react';
import { FaMapMarkerAlt, FaVideo } from 'react-icons/fa';
import { api } from '../api.js';
import { Champ, Etat, Titre } from '../components/Elements.jsx';
import { Lien, naviguer, useApp, useChargement } from '../outils.jsx';

function Formulaire({ seance, modules }) {
  const { notifier } = useApp();
  const [mode, setMode] = useState(seance?.mode ?? 'PRESENTIEL');
  const [erreur, setErreur] = useState(null);
  const [occupe, setOccupe] = useState(false);

  const envoyer = async (e) => {
    e.preventDefault();
    setOccupe(true);
    setErreur(null);
    const { jour, debut, fin, ...d } = Object.fromEntries(new FormData(e.target));
    const corps = { ...d, dateDebut: `${jour}T${debut}`, dateFin: `${jour}T${fin}`, placesMax: Number(d.placesMax) };
    try {
      await (seance ? api('PUT', `/seances/${seance.id}`, corps) : api('POST', '/seances', corps));
      notifier(seance ? 'La séance est modifiée.' : 'La séance est publiée.');
      naviguer('/mes-seances');
    } catch (err) {
      setErreur(err);
      setOccupe(false);
    }
  };

  return (
    <form className="panneau formulaire" onSubmit={envoyer}>
      <Champ label="Titre" large><input name="titre" required maxLength={100} defaultValue={seance?.titre} placeholder="Ex. : Intégrales multiples, exercices corrigés" /></Champ>
      <Champ label="Module" large>
        {seance ? <input value={seance.module.nom} disabled /> : (
          <select name="moduleId" required defaultValue="">
            <option value="" disabled>Choisir un module</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
          </select>
        )}
      </Champ>
      <fieldset className="choix">
        <legend>Mode</legend>
        <label><input type="radio" name="mode" value="PRESENTIEL" checked={mode === 'PRESENTIEL'} onChange={() => setMode('PRESENTIEL')} /><span><FaMapMarkerAlt /> Présentiel</span></label>
        <label><input type="radio" name="mode" value="EN_LIGNE" checked={mode === 'EN_LIGNE'} onChange={() => setMode('EN_LIGNE')} /><span><FaVideo /> En ligne</span></label>
      </fieldset>
      {mode === 'PRESENTIEL'
        ? <Champ key="salle" label="Salle" large><input name="salle" required maxLength={60} defaultValue={seance?.salle ?? ''} placeholder="Ex. : B05" /></Champ>
        : <Champ key="lien" label="Lien de visioconférence" large><input name="lienVisio" type="url" required defaultValue={seance?.lienVisio ?? ''} placeholder="https://" /></Champ>}
      <Champ label="Date"><input name="jour" type="date" required min={new Date().toLocaleDateString('en-CA')} defaultValue={seance?.dateDebut.slice(0, 10)} /></Champ>
      <Champ label="Places" aide={seance && seance.nbInscrits > 0 ? `Déjà inscrits : ${seance.nbInscrits}` : null}>
        <input name="placesMax" type="number" required min={Math.max(1, seance?.nbInscrits ?? 1)} max={200} defaultValue={seance?.placesMax ?? 10} />
      </Champ>
      <Champ label="Début"><input name="debut" type="time" required defaultValue={seance?.dateDebut.slice(11)} /></Champ>
      <Champ label="Fin"><input name="fin" type="time" required defaultValue={seance?.dateFin.slice(11)} /></Champ>
      <Champ label="Programme (facultatif)" large><textarea name="description" rows={4} maxLength={600} defaultValue={seance?.description} /></Champ>
      {erreur && <Etat erreur={erreur} />}
      <div className="large actions">
        <Lien vers="/mes-seances" className="bouton contour">Annuler</Lien>
        <button className="bouton" disabled={occupe}>{seance ? 'Enregistrer' : 'Publier la séance'}</button>
      </div>
    </form>
  );
}

export default function FormulaireSeance({ id }) {
  const modules = useChargement('/modules');
  const seance = useChargement(id ? `/seances/${id}` : '/modules');
  const pret = modules.donnees && seance.donnees;
  return (
    <>
      <Titre>{id ? 'Modifier la séance' : 'Proposer une séance'}</Titre>
      <div className="conteneur bloc moyen">
        {pret ? <Formulaire seance={id ? seance.donnees : null} modules={modules.donnees} /> : <Etat erreur={modules.erreur ?? seance.erreur} />}
      </div>
    </>
  );
}