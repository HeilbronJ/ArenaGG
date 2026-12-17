-- Ejecutar una sola vez en la base de datos ArenaGG que ya existe.
-- Esta migración agrega el indicador usado para evitar generar dos veces el calendario.
-- El límite de 16 también se valida en el backend. No se agrega un CHECK a una base
-- existente para no bloquear la migración si ya contiene torneos históricos con cupos mayores.
ALTER TABLE torneos
  ADD COLUMN calendario_generado_en DATETIME NULL
  AFTER indicaciones_actualizadas_en;

-- Acelera la comprobación de partidos pendientes al guardar resultados.
CREATE INDEX idx_partidos_pendientes ON partidos (torneo_id, jugado);
