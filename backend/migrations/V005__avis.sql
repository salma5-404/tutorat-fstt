-- TUT-15 / TUT-16 : avis, un seul par inscription (RG6)
CREATE TABLE avis (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  inscription_id INTEGER NOT NULL UNIQUE REFERENCES inscriptions (id),
  note           INTEGER NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire    TEXT NOT NULL,
  date_creation  TEXT NOT NULL
);
