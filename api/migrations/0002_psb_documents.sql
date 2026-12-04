ALTER TABLE psb_registrations ADD COLUMN doc_photo_key TEXT;
ALTER TABLE psb_registrations ADD COLUMN doc_kk_key TEXT;
ALTER TABLE psb_registrations ADD COLUMN doc_akta_key TEXT;

CREATE TABLE psb_registration_sequences (
  year INTEGER PRIMARY KEY NOT NULL,
  last_number INTEGER NOT NULL CHECK (last_number BETWEEN 1 AND 9999)
);
