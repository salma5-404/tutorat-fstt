/** Erreur métier : code HTTP, message lisible et règle concernée (RG1, RG2, ...). */
export class ErreurMetier extends Error {
  constructor(status, message, regle = null) {
    super(message);
    this.status = status;
    this.regle = regle;
  }
}

export function texte(valeur, champ, { min = 1, max = 200 } = {}) {
  const v = typeof valeur === 'string' ? valeur.trim() : '';
  if (v.length < min) {
    throw new ErreurMetier(400, min > 1 ? `${champ} : ${min} caractères minimum.` : `${champ} : ce champ est obligatoire.`);
  }
  if (v.length > max) throw new ErreurMetier(400, `${champ} : ${max} caractères maximum.`);
  return v;
}

export function identifiant(valeur) {
  const n = Number(valeur);
  if (!Number.isInteger(n) || n < 1) throw new ErreurMetier(400, 'Identifiant invalide.');
  return n;
}
