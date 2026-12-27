-- TUT-8 : modules, archivables (RG8)
CREATE TABLE modules (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nom         TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  actif       INTEGER NOT NULL DEFAULT 1 CHECK (actif IN (0, 1))
);
