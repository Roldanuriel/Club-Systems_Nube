-- Clubs extemporáneos y baja lógica para conservar historial.
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS extemporaneo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS idx_clubs_activo ON clubs(activo);
