-- TUT-9 / TUT-10 : séances de tutorat (RG5)
-- Les dates sont en heure locale, au format AAAA-MM-JJTHH:MM
CREATE TABLE seances (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  titre       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  module_id   INTEGER NOT NULL REFERENCES modules (id),
  tuteur_id   INTEGER NOT NULL REFERENCES utilisateurs (id),
  mode        TEXT NOT NULL CHECK (mode IN ('PRESENTIEL', 'EN_LIGNE')),
  salle       TEXT,
  lien_visio  TEXT,
  date_debut  TEXT NOT NULL,
  date_fin    TEXT NOT NULL,
  places_max  INTEGER NOT NULL CHECK (places_max >= 1),
  statut      TEXT NOT NULL DEFAULT 'PREVUE'
              CHECK (statut IN ('PREVUE', 'COMPLETE', 'ANNULEE', 'TERMINEE')),
  CHECK (date_fin > date_debut),
  CHECK ((mode = 'PRESENTIEL' AND salle IS NOT NULL AND salle <> '')
      OR (mode = 'EN_LIGNE' AND lien_visio IS NOT NULL AND lien_visio <> ''))
);
CREATE INDEX idx_seances_date ON seances (date_debut);
CREATE INDEX idx_seances_tuteur ON seances (tuteur_id);
