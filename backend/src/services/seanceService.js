// TUT-9, TUT-10, TUT-17 : créer, consulter et modifier les séances - règle RG5
import { db, maintenant, transaction } from '../models/db.js';
import { ErreurMetier, identifiant, texte } from './erreurs.js';
import { trouverModule } from './moduleService.js';

const SELECTION = `
  SELECT s.*, m.nom AS module_nom, m.code AS module_code,
         u.nom AS tuteur_nom, u.prenom AS tuteur_prenom,
         (SELECT COUNT(*) FROM inscriptions i WHERE i.seance_id = s.id AND i.statut = 'ACTIVE') AS nb_inscrits,
         (SELECT i.id FROM inscriptions i
           WHERE i.seance_id = s.id AND i.statut = 'ACTIVE' AND i.etudiant_id = ?) AS mon_inscription
  FROM seances s
  JOIN modules m ON m.id = s.module_id
  JOIN utilisateurs u ON u.id = s.tuteur_id`;

const versJson = (s, lecteur) => ({
  id: s.id,
  titre: s.titre,
  description: s.description,
  module: { id: s.module_id, nom: s.module_nom, code: s.module_code },
  tuteur: { id: s.tuteur_id, nom: s.tuteur_nom, prenom: s.tuteur_prenom, },
  mode: s.mode,
  salle: s.salle,
  lienVisio: lecteur ? s.lien_visio : null, // le lien n'est pas montré aux visiteurs non connectés
  dateDebut: s.date_debut,
  dateFin: s.date_fin,
  placesMax: s.places_max,
  nbInscrits: s.nb_inscrits,
  placesRestantes: s.places_max - s.nb_inscrits,
  statut: s.statut,
  commencee: s.date_debut <= maintenant(),
  monInscriptionId: s.mon_inscription,
});

export function trouverSeance(id, lecteur = null) {
  const s = db.prepare(`${SELECTION} WHERE s.id = ?`).get(lecteur?.id ?? 0, id);
  if (!s) throw new ErreurMetier(404, 'Séance introuvable.');
  return versJson(s, lecteur);
}

/** TUT-10 : catalogue filtrable. */
export function listerSeances(filtres = {}, lecteur = null) {
  const conditions = [];
  const valeurs = [];
  const ajouter = (sql, ...v) => { conditions.push(sql); valeurs.push(...v); };
  if (filtres.module) ajouter('s.module_id = ?', identifiant(filtres.module));
  if (filtres.tuteur) ajouter('s.tuteur_id = ?', identifiant(filtres.tuteur));
  if (filtres.mode) ajouter('s.mode = ?', String(filtres.mode));
  if (filtres.statut) ajouter('s.statut = ?', String(filtres.statut));
  if (filtres.date) ajouter('substr(s.date_debut, 1, 10) = ?', String(filtres.date));
  if (filtres.aVenir === '1') ajouter('s.date_debut > ?', maintenant());
  if (filtres.q) {
    const motif = `%${String(filtres.q).trim().replace(/[\\%_]/g, '\\$&')}%`;
    ajouter(`(s.titre LIKE ? ESCAPE '\\' OR m.nom LIKE ? ESCAPE '\\' OR u.prenom || ' ' || u.nom LIKE ? ESCAPE '\\')`, motif, motif, motif);
  }
  const ou = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const ordre = filtres.aVenir === '1' ? 'ASC' : 'DESC';
  return db.prepare(`${SELECTION} ${ou} ORDER BY s.date_debut ${ordre}, s.id`)
    .all(lecteur?.id ?? 0, ...valeurs)
    .map((s) => versJson(s, lecteur));
}

function validerDate(valeur, champ) {
  const ok = typeof valeur === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valeur)
    && !Number.isNaN(Date.parse(`${valeur}:00Z`)) && new Date(`${valeur}:00Z`).toISOString().startsWith(valeur);
  if (!ok) throw new ErreurMetier(400, `${champ} : date invalide.`);
  return valeur;
}

/** RG5 : salle obligatoire en présentiel, URL valide en ligne ; date future ; au moins 1 place. */
function valider(d) {
  const v = {
    titre: texte(d.titre, 'Titre', { max: 100 }),
    description: texte(d.description ?? '', 'Description', { min: 0, max: 600 }),
    mode: d.mode,
    salle: null,
    lien: null,
    debut: validerDate(d.dateDebut, 'Début'),
    fin: validerDate(d.dateFin, 'Fin'),
    places: Number(d.placesMax),
  };
  if (v.mode === 'PRESENTIEL') {
    if (!String(d.salle ?? '').trim()) throw new ErreurMetier(400, 'Indiquez la salle pour une séance en présentiel.', 'RG5');
    v.salle = texte(d.salle, 'Salle', { max: 60 });
  } else if (v.mode === 'EN_LIGNE') {
    const url = URL.parse(String(d.lienVisio ?? '').trim());
    if (!url || !['http:', 'https:'].includes(url.protocol)) {
      throw new ErreurMetier(400, 'Indiquez un lien de visioconférence valide (https://...).', 'RG5');
    }
    v.lien = url.href;
  } else {
    throw new ErreurMetier(400, 'Choisissez le mode présentiel ou en ligne.', 'RG5');
  }
  if (v.debut <= maintenant()) throw new ErreurMetier(400, 'La séance doit commencer dans le futur.');
  if (v.fin <= v.debut) throw new ErreurMetier(400, "L'heure de fin doit être après l'heure de début.");
  if (!Number.isInteger(v.places) || v.places < 1 || v.places > 200) {
    throw new ErreurMetier(400, 'Le nombre de places doit être compris entre 1 et 200.');
  }
  return v;
}

/** TUT-9 */
export function creerSeance(d, tuteur) {
  const v = valider(d);
  const module = trouverModule(identifiant(d.moduleId));
  if (!module.actif) throw new ErreurMetier(400, 'Ce module est archivé.', 'RG8');
  const r = db.prepare(`
    INSERT INTO seances (titre, description, module_id, tuteur_id, mode, salle, lien_visio, date_debut, date_fin, places_max)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(v.titre, v.description, module.id, tuteur.id, v.mode, v.salle, v.lien, v.debut, v.fin, v.places);
  return trouverSeance(Number(r.lastInsertRowid), tuteur);
}

/** TUT-17 : modifier une séance à venir, sans descendre sous le nombre d'inscrits. */
export function modifierSeance(id, d, tuteur) {
  return transaction(() => {
    const s = trouverSeance(id, tuteur);
    if (s.tuteur.id !== tuteur.id) throw new ErreurMetier(403, 'Cette séance appartient à un autre tuteur.');
    if (!['PREVUE', 'COMPLETE'].includes(s.statut) || s.commencee) {
      throw new ErreurMetier(409, 'Seule une séance à venir peut être modifiée.', 'RG4');
    }
    const v = valider(d);
    if (v.places < s.nbInscrits) {
      throw new ErreurMetier(409, `Impossible de descendre sous le nombre d'inscrits (${s.nbInscrits}).`);
    }
    db.prepare(`UPDATE seances SET titre = ?, description = ?, mode = ?, salle = ?, lien_visio = ?,
                date_debut = ?, date_fin = ?, places_max = ? WHERE id = ?`)
      .run(v.titre, v.description, v.mode, v.salle, v.lien, v.debut, v.fin, v.places, id);
    recalculerStatut(id);
    return trouverSeance(id, tuteur);
  });
}

/** RG3 : PREVUE <-> COMPLETE selon les places. À appeler dans une transaction. */
export function recalculerStatut(id) {
  const s = trouverSeance(id);
  if (s.statut !== 'PREVUE' && s.statut !== 'COMPLETE') return;
  db.prepare('UPDATE seances SET statut = ? WHERE id = ?').run(s.placesRestantes > 0 ? 'PREVUE' : 'COMPLETE', id);
}
