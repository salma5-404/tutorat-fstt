CREATE TABLE seances (
  id SERIAL PRIMARY KEY,
  titre VARCHAR(150) NOT NULL,
  module_id INT NOT NULL REFERENCES modules(id),
  tuteur_id INT NOT NULL REFERENCES utilisateurs(id),
  mode VARCHAR(12) NOT NULL CHECK (mode IN ('PRESENTIEL','EN_LIGNE')),
  salle VARCHAR(50),
  lien_visio VARCHAR(300),
  date_debut TIMESTAMPTZ NOT NULL,
  date_fin TIMESTAMPTZ NOT NULL,
  places_max INT NOT NULL CHECK (places_max >= 1),
  statut VARCHAR(10) NOT NULL DEFAULT 'PREVUE'
    CHECK (statut IN ('PREVUE','COMPLETE','ANNULEE','TERMINEE')),
  CHECK (date_fin > date_debut),
  CHECK ((mode = 'PRESENTIEL' AND COALESCE(salle,'') <> '')
      OR (mode = 'EN_LIGNE' AND COALESCE(lien_visio,'') <> ''))
);