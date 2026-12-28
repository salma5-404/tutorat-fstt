-- TUT-11 / TUT-12 : inscriptions
CREATE TABLE inscriptions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  etudiant_id      INTEGER NOT NULL REFERENCES utilisateurs (id),
  seance_id        INTEGER NOT NULL REFERENCES seances (id),
  date_inscription TEXT NOT NULL,
  statut           TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (statut IN ('ACTIVE', 'ANNULEE'))
);
-- RG2 : une seule inscription ACTIVE par étudiant et par séance.
-- L'index est partiel : les inscriptions annulées restent dans l'historique.
CREATE UNIQUE INDEX uq_inscription_active
  ON inscriptions (etudiant_id, seance_id) WHERE statut = 'ACTIVE';
CREATE INDEX idx_inscriptions_seance ON inscriptions (seance_id, statut);
