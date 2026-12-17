-- Ejecutar una sola vez en la base de datos ArenaGG que ya existe.
-- La columna también está incluida en el esquema completo arenagg.sql.
ALTER TABLE torneos
  ADD COLUMN calendario_generado_en DATETIME NULL
  AFTER indicaciones_actualizadas_en;

-- Mantiene el límite también a nivel de base de datos.
ALTER TABLE torneos
  ADD CONSTRAINT chk_torneos_max_participantes
  CHECK (max_participantes BETWEEN 2 AND 16);
