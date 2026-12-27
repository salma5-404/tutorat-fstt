-- TUT-6 / TUT-7 : comptes et rôles (RO1, RO2)
CREATE TABLE utilisateurs (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  nom               TEXT NOT NULL,
  prenom            TEXT NOT NULL,
  email             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  mot_de_passe_hash TEXT NOT NULL,
  role              TEXT NOT NULL CHECK (role IN ('ETUDIANT', 'TUTEUR', 'ADMIN')),
  date_creation     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
