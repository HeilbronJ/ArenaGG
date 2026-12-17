# Backend de ArenaGG

API de ArenaGG desarrollada con Node.js, Express y MySQL.

## Calendario automático de torneos

El servidor revisa los torneos publicados cada minuto. Cuando han pasado 24 horas desde el cierre de inscripciones, genera el calendario si todavía no existe y hay al menos dos participantes activos.

Reglas aplicadas:

- Máximo de 16 participantes por torneo.
- Formato todos contra todos: cada pareja se enfrenta una sola vez.
- Una jornada por día.
- Máximo de 8 partidos por jornada.
- El primer partido queda programado exactamente 24 horas después del cierre de inscripciones.
- Si hay un número impar de participantes, cada uno tiene una jornada de descanso.
- El calendario se guarda en `partidos` y `calendario_generado_en` evita generarlo más de una vez.

El planificador se inicia desde `server.js`. Por eso, el proceso del backend debe permanecer activo para generar los calendarios. Si el servidor se reinicia, vuelve a revisar los torneos pendientes.

### Base de datos

Si estás creando una base de datos desde cero, ejecuta `database/arenagg.sql`.

Si ya tienes la base de datos ArenaGG, ejecuta una sola vez:

```text
database/migracion_calendario_automatico.sql
```

La migración agrega la marca de generación y el índice para consultar partidos pendientes. No reduce automáticamente los cupos de torneos históricos. El backend limita a 16 las nuevas inscripciones y la generación se detiene si un torneo ya tiene más de 16 participantes activos.

### Registrar o corregir resultados

El organizador propietario del torneo puede usar:

```http
PUT /api/organizador/torneos/:id/partidos/:partidoId/resultado
Content-Type: application/json
Authorization: Bearer <token>
```

Cuerpo de ejemplo:

```json
{
  "puntaje_a": 2,
  "puntaje_b": 1
}
```

Los marcadores deben ser enteros entre 0 y 65535. Si ambos marcadores son iguales, el partido se registra como empate. El organizador puede corregir un resultado y la tabla de posiciones se vuelve a calcular con los partidos guardados.

Puntuación:

- Victoria: 3 puntos.
- Empate: 1 punto para cada participante.
- Derrota: 0 puntos.

El torneo cambia a estado `finalizado` cuando todos sus partidos tienen resultado.

## Pruebas

Desde esta carpeta ejecuta:

```bash
npm test
```

Las pruebas verifican el calendario todos contra todos para cupos de 2 a 16 participantes, los descansos cuando el número es impar y el cálculo de la tabla de posiciones.
