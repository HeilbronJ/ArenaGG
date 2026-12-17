// ArenaGG - calendario.js
// Genera un todos-contra-todos (método del círculo) una sola vez por torneo.
const pool = require("./database/conexion");

function crearJornadas(participantes) {
  const rueda = [...participantes];
  if (rueda.length % 2 !== 0) rueda.push(null); // descanso cuando hay cantidad impar

  const totalRondas = rueda.length - 1;
  const partidosPorRonda = rueda.length / 2;
  const jornadas = [];

  for (let ronda = 0; ronda < totalRondas; ronda++) {
    const partidos = [];

    for (let i = 0; i < partidosPorRonda; i++) {
      const a = rueda[i];
      const b = rueda[rueda.length - 1 - i];
      if (a !== null && b !== null) partidos.push([a, b]);
    }

    jornadas.push(partidos);
    // El primer participante queda fijo; los demás rotan una posición.
    rueda.splice(1, 0, rueda.pop());
  }

  return jornadas;
}

async function generarCalendario(torneoId) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    const [torneos] = await conexion.query(
      `SELECT id, inscripcion_fin, calendario_generado_en, estado,
              (inscripcion_fin <= DATE_SUB(NOW(), INTERVAL 24 HOUR)) AS listo
       FROM torneos
       WHERE id = ? AND activo = 1
       FOR UPDATE`,
      [torneoId]
    );
    const torneo = torneos[0];

    if (!torneo || torneo.estado !== "publicado" || torneo.calendario_generado_en || !torneo.listo) {
      await conexion.rollback();
      return false;
    }

    const [inscripciones] = await conexion.query(
      `SELECT id
       FROM inscripciones
       WHERE torneo_id = ? AND activo = 1
       ORDER BY inscrito_en, id
       FOR UPDATE`,
      [torneoId]
    );

    // No se marca como generado: si todavía no hay suficientes inscritos,
    // el organizador puede resolverlo y el proceso volverá a comprobarlo.
    if (inscripciones.length < 2) {
      await conexion.rollback();
      return false;
    }
    if (inscripciones.length > 16) {
      throw new Error(`El torneo ${torneoId} supera el máximo de 16 participantes.`);
    }

    const ids = inscripciones.map((fila) => Number(fila.id));
    const jornadas = crearJornadas(ids);
    const [base] = await conexion.query(
      "SELECT DATE_ADD(inscripcion_fin, INTERVAL 24 HOUR) AS primera_fecha FROM torneos WHERE id = ?",
      [torneoId]
    );

    for (let indice = 0; indice < jornadas.length; indice++) {
      const ronda = `Jornada ${indice + 1}`;
      for (const [a, b] of jornadas[indice]) {
        await conexion.query(
          `INSERT INTO partidos
             (torneo_id, ronda, fecha_hora, inscripcion_a, inscripcion_b)
           VALUES (?, ?, DATE_ADD(?, INTERVAL ? DAY), ?, ?)`,
          [torneoId, ronda, base[0].primera_fecha, indice, a, b]
        );
      }
    }

    await conexion.query(
      "UPDATE torneos SET calendario_generado_en = NOW() WHERE id = ?",
      [torneoId]
    );

    await conexion.commit();
    return true;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function generarCalendariosPendientes() {
  const [torneos] = await pool.query(
    `SELECT id
     FROM torneos
     WHERE activo = 1
       AND estado = 'publicado'
       AND calendario_generado_en IS NULL
       AND inscripcion_fin <= DATE_SUB(NOW(), INTERVAL 24 HOUR)
     ORDER BY inscripcion_fin, id
     LIMIT 50`
  );

  for (const torneo of torneos) {
    try {
      await generarCalendario(torneo.id);
    } catch (error) {
      console.error(`No se pudo generar el calendario del torneo ${torneo.id}:`, error.message);
    }
  }
}

module.exports = { crearJornadas, generarCalendario, generarCalendariosPendientes };
