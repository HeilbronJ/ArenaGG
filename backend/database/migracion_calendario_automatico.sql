-- Ejecutar una sola vez en la base de datos ArenaGG que ya existe.
-- La columna también está incluida en el esquema completo arenagg.sql.
ALTER TABLE torneos
  ADD COLUMN calendario_generado_en DATETIME NULL
  AFTER indicaciones_actualizadas_en;
