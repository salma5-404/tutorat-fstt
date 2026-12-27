// TUT-8 : gestion des modules
import { useState } from 'react';
import { FaArchive, FaEdit, FaPlus, FaTrash, FaUndo } from 'react-icons/fa';
import { api } from '../api.js';
import { Champ, Confirmation, Etat, Modale, Titre } from '../components/Elements.jsx';
import { useApp, useChargement } from '../outils.jsx';

function FormulaireModule({ module, fermer, reussi }) {
  const [erreur, setErreur] = useState(null);
  const envoyer = async (e) => {
    e.preventDefault();
    const corps = Object.fromEntries(new FormData(e.target));
    try {
      await (module ? api('PUT', `/modules/${module.id}`, corps) : api('POST', '/modules', corps));
      reussi();
    } catch (err) { setErreur(err); }
  };
  return (
    <Modale titre={module ? 'Modifier le module' : 'Ajouter un module'} fermer={fermer}>
      <form onSubmit={envoyer}>
        <Champ label="Code"><input name="code" required maxLength={12} defaultValue={module?.code} placeholder="Ex. : MATH" /></Champ>
        <Champ label="Nom"><input name="nom" required maxLength={80} defaultValue={module?.nom} /></Champ>
        <Champ label="Description (facultatif)"><textarea name="description" rows={3} maxLength={300} defaultValue={module?.description} /></Champ>
        {erreur && <Etat erreur={erreur} />}
        <footer><button type="button" className="bouton contour" onClick={fermer}>Retour</button><button className="bouton">Enregistrer</button></footer>
      </form>
    </Modale>
  );
}

export function GestionModules() {
  const { notifier } = useApp();
  const { donnees, erreur, recharger } = useChargement('/modules?tous=1');
  const [fenetre, setFenetre] = useState(null);
  const fermer = () => setFenetre(null);
  const fini = (message) => { fermer(); notifier(message); recharger(); };

  return (
    <>
      <Titre sous="Un module déjà utilisé par une séance est archivé au lieu d’être supprimé."
        action={<button type="button" className="bouton" onClick={() => setFenetre({ type: 'editer' })}><FaPlus /> Ajouter un module</button>}>
        Gestion des modules
      </Titre>
      <div className="conteneur bloc">
        {!donnees ? <Etat erreur={erreur} /> : (
          <div className="tableau">
            <table>
              <thead><tr><th>Code</th><th>Module</th><th className="droite">Séances</th><th>État</th><th>Actions</th></tr></thead>
              <tbody>
                {donnees.map((m) => (
                  <tr key={m.id} className={m.actif ? '' : 'archive'}>
                    <td><b>{m.code}</b></td>
                    <td>{m.nom}<small>{m.description}</small></td>
                    <td className="droite">{m.nbSeances}</td>
                    <td>{m.actif ? 'Actif' : 'Archivé'}</td>
                    <td>
                      <div className="actions">
                        <button type="button" className="bouton contour petit" onClick={() => setFenetre({ type: 'editer', module: m })}><FaEdit /> Modifier</button>
                        {m.actif ? (
                          <button type="button" className="bouton contour rouge petit" onClick={() => setFenetre({ type: 'retirer', module: m })}>
                            {m.nbSeances ? <><FaArchive /> Archiver</> : <><FaTrash /> Supprimer</>}
                          </button>
                        ) : (
                          <button type="button" className="bouton contour petit" onClick={async () => {
                            try { await api('PATCH', `/modules/${m.id}/actif`, { actif: true }); fini('Le module est réactivé.'); } catch (e) { notifier(e.message, 'erreur'); }
                          }}><FaUndo /> Réactiver</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {fenetre?.type === 'editer' && <FormulaireModule module={fenetre.module} fermer={fermer} reussi={() => fini('Le module est enregistré.')} />}
      {fenetre?.type === 'retirer' && (
        <Confirmation
          titre={`${fenetre.module.nbSeances ? 'Archiver' : 'Supprimer'} « ${fenetre.module.nom} » ?`}
          texte={fenetre.module.nbSeances ? 'Il ne sera plus proposé aux tuteurs. Ses séances sont conservées.' : 'Ce module n’est utilisé par aucune séance.'}
          bouton={fenetre.module.nbSeances ? 'Archiver' : 'Supprimer'} fermer={fermer}
          action={async () => {
            const { resultat } = await api('DELETE', `/modules/${fenetre.module.id}`);
            notifier(resultat === 'ARCHIVE' ? 'Le module est archivé.' : 'Le module est supprimé.');
            recharger();
          }}
        />
      )}
    </>
  );
}

