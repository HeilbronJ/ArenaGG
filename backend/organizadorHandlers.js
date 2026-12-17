// ArenaGG - handlersOrganizador.js
//
// Todas las rutas son del propio organizador: cada consulta filtra por organizador_id = el del token,
// así que nadie puede ver ni tocar los torneos de otra persona.
//
// Requiere las columnas sala_indicaciones e indicaciones_actualizadas_en de la tabla torneos.

const pool = require("./database/conexion");

// Error esperado: se convierte en una respuesta con su estado (400, 403, 404, 409...).
class ErrorDeNegocio extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

const FORMATO_FECHA = "%Y-%m-%d %H:%i:%s";

// La fase que ve el panel: borrador | cancelado | abierto | en_curso | finalizado.
const FASE_SQL = `
  CASE
    WHEN t.estado = 'borrador' THEN 'borrador'
    WHEN t.estado = 'cancelado' THEN 'cancelado'
    WHEN t.estado = 'finalizado' THEN 'finalizado'
    WHEN NOW() >= t.fecha_inicio THEN 'en_curso'
    ELSE 'abierto'
  END`;

// ----- Utilidades -----

// Envuelve un manejador: los ErrorDeNegocio salen como respuesta y cualquier otro error como un 500.
function protegido(nombre, manejador) {
  return async (req, res) => {
    try {
      await manejador(req, res);
    } catch (error) {
      if (error instanceof ErrorDeNegocio) {
        return res.status(error.estado).json({ ok: false, mensaje: error.message });
      }
      console.error(`Error en ${nombre}:`, error.message);
      res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
    }
  };
}

// Hace varias operaciones juntas: si una falla, se deshacen todas.
async function enTransaccion(trabajo) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await trabajo(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

function leerId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new ErrorDeNegocio(400, "Id de torneo no válido.");
  return id;
}

// Acepta "2026-12-20 18:30", "2026-12-20T18:30" o con segundos, y devuelve "2026-12-20 18:30:00".
// Devuelve null si viene vacía y undefined si no es una fecha real.
function normalizarFecha(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  if (typeof valor !== "string") return undefined;

  const partes = valor.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!partes) return undefined;

  const [, anio, mes, dia, hora, minuto, segundo = "00"] = partes;
  const fecha = new Date(Date.UTC(+anio, +mes - 1, +dia, +hora, +minuto, +segundo));
  const esReal =
    fecha.getUTCFullYear() === +anio &&
    fecha.getUTCMonth() === +mes - 1 &&
    fecha.getUTCDate() === +dia &&
    fecha.getUTCHours() === +hora &&
    fecha.getUTCMinutes() === +minuto &&
    fecha.getUTCSeconds() === +segundo;

  return esReal ? `${anio}-${mes}-${dia} ${hora}:${minuto}:${segundo}` : undefined;
}

// Revisa y limpia los datos del formulario (sirve para crear y para editar).
async function leerDatos(cuerpo) {
  const c = cuerpo || {};

  const nombre = typeof c.nombre === "string" ? c.nombre.trim() : "";
  if (nombre.length < 3 || nombre.length > 100) {
    throw new ErrorDeNegocio(400, "El nombre del torneo debe tener entre 3 y 100 caracteres.");
  }

  const descripcion = typeof c.descripcion === "string" ? c.descripcion.trim() : "";
  if (descripcion.length > 1000) {
    throw new ErrorDeNegocio(400, "La descripción no puede pasar de 1000 caracteres.");
  }

  const juegoId = Number(c.juego_id);
  if (!Number.isInteger(juegoId) || juegoId < 1) throw new ErrorDeNegocio(400, "Elige el juego del torneo.");

  if (!["individual", "equipos"].includes(c.modalidad)) {
    throw new ErrorDeNegocio(400, "La modalidad debe ser individual o por equipos.");
  }

  const cupo = Number(c.cupo);
  if (!Number.isInteger(cupo) || cupo < 2 || cupo > 16) {
    throw new ErrorDeNegocio(400, "El cupo debe ser un número entre 2 y 16 participantes.");
  }

  let jugadoresPorEquipo = null;
  if (c.modalidad === "equipos") {
    jugadoresPorEquipo = Number(c.jugadores_por_equipo);
    if (!Number.isInteger(jugadoresPorEquipo) || jugadoresPorEquipo < 2 || jugadoresPorEquipo > 20) {
      throw new ErrorDeNegocio(400, "Los jugadores por equipo deben ser un número entre 2 y 20.");
    }
  }

  const inscripcionInicio = normalizarFecha(c.inscripcion_inicio);
  const inscripcionFin = normalizarFecha(c.inscripcion_fin);
  const fechaInicio = normalizarFecha(c.fecha_inicio);
  const fechaFin = normalizarFecha(c.fecha_fin);

  if (!inscripcionInicio || !inscripcionFin || !fechaInicio) {
    throw new ErrorDeNegocio(400, "Completa las fechas de inscripción y la fecha de inicio con fechas válidas.");
  }
  if (fechaFin === undefined) throw new ErrorDeNegocio(400, "La fecha de fin no es válida.");

  // Las fechas tienen el mismo formato, así que se pueden comparar como texto.
  if (inscripcionInicio >= inscripcionFin) {
    throw new ErrorDeNegocio(400, "Las inscripciones deben cerrar después de abrir.");
  }
  const [inicioProgramado] = await pool.query(
    "SELECT DATE_FORMAT(DATE_ADD(?, INTERVAL 24 HOUR), '%Y-%m-%d %H:%i:%s') AS fecha",
    [inscripcionFin]
  );
  if (fechaInicio !== inicioProgramado[0].fecha) {
    throw new ErrorDeNegocio(400, "La fecha de inicio debe ser exactamente 24 horas después del cierre de inscripciones.");
  }
  if (fechaFin && fechaFin <= fechaInicio) {
    throw new ErrorDeNegocio(400, "El torneo debe terminar después de empezar.");
  }

  const [juegos] = await pool.query("SELECT id FROM juegos WHERE id = ? AND activo = 1", [juegoId]);
  if (juegos.length === 0) throw new ErrorDeNegocio(400, "Ese juego no está disponible.");

  return {
    nombre,
    descripcion: descripcion || null,
    juego_id: juegoId,
    modalidad: c.modalidad,
    cupo,
    jugadores_por_equipo: jugadoresPorEquipo,
    inscripcion_inicio: inscripcionInicio,
    inscripcion_fin: inscripcionFin,
    fecha_inicio: fechaInicio,
    fecha_fin: fechaFin,
  };
}

// Lee torneos con la forma que espera el panel. "donde" lo escribe este archivo, nunca el usuario.
async function consultarTorneos(donde, parametros) {
  const [filas] = await pool.query(
    `SELECT t.id, t.nombre, t.descripcion, t.juego_id, j.nombre AS juego, t.modalidad,
            t.jugadores_por_equipo, LEAST(t.max_participantes, 16) AS cupo,
            (SELECT COUNT(*) FROM inscripciones i WHERE i.torneo_id = t.id AND i.activo = 1) AS inscritos,
            DATE_FORMAT(t.inscripcion_inicio, '${FORMATO_FECHA}') AS inscripcion_inicio,
            DATE_FORMAT(t.inscripcion_fin, '${FORMATO_FECHA}') AS inscripcion_fin,
            DATE_FORMAT(t.fecha_inicio, '${FORMATO_FECHA}') AS fecha_inicio,
            DATE_FORMAT(t.fecha_fin, '${FORMATO_FECHA}') AS fecha_fin,
            t.sala_indicaciones, t.indicaciones,
            ${FASE_SQL} AS fase
     FROM torneos t
     JOIN juegos j ON j.id = t.juego_id
     WHERE ${donde}
     ORDER BY t.fecha_inicio DESC, t.id DESC`,
    parametros
  );

  return filas.map((f) => {
    const inscritos = Number(f.inscritos);
    return {
      id: f.id,
      nombre: f.nombre,
      descripcion: f.descripcion,
      juego_id: f.juego_id,
      juego: f.juego,
      modalidad: f.modalidad,
      jugadores_por_equipo: f.jugadores_por_equipo,
      cupo: f.cupo,
      inscritos,
      lleno: inscritos >= f.cupo,
      inscripcion_inicio: f.inscripcion_inicio,
      inscripcion_fin: f.inscripcion_fin,
      fecha_inicio: f.fecha_inicio,
      fecha_fin: f.fecha_fin,
      fase: f.fase,
      indicaciones: f.sala_indicaciones || f.indicaciones ? { sala: f.sala_indicaciones, texto: f.indicaciones } : null,
    };
  });
}

// ----- Guardia: solo organizadores con la cuenta activa -----
// Va después de verificarToken. El rol se lee de la base de datos, nunca del navegador.

async function exigirOrganizador(req, res, next) {
  try {
    const [filas] = await pool.query(
      `SELECT u.activo, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.id = ?`,
      [req.usuario.id]
    );
    const cuenta = filas[0];

    if (!cuenta || !cuenta.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }
    if (cuenta.rol !== "organizador") {
      return res.status(403).json({ ok: false, mensaje: "Solo los organizadores pueden usar este panel." });
    }

    next();
  } catch (error) {
    console.error("Error al comprobar el rol de organizador:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// ----- GET /api/organizador/resumen -----

const obtenerResumen = protegido("obtenerResumen", async (req, res) => {
  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS torneos,
            COALESCE(SUM(t.estado = 'borrador'), 0) AS borradores,
            COALESCE(SUM(t.estado IN ('publicado', 'finalizado')), 0) AS publicados
     FROM torneos t
     WHERE t.organizador_id = ? AND t.activo = 1`,
    [req.usuario.id]
  );

  const [inscritos] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM inscripciones i
     JOIN torneos t ON t.id = i.torneo_id
     WHERE t.organizador_id = ? AND t.activo = 1 AND t.estado IN ('publicado', 'finalizado') AND i.activo = 1`,
    [req.usuario.id]
  );

  res.json({
    ok: true,
    resumen: {
      torneos: Number(conteo[0].torneos),
      borradores: Number(conteo[0].borradores),
      publicados: Number(conteo[0].publicados),
      inscritos: Number(inscritos[0].total),
    },
  });
});

// ----- GET /api/organizador/torneos -----

const listarTorneos = protegido("listarTorneos", async (req, res) => {
  const torneos = await consultarTorneos("t.organizador_id = ? AND t.activo = 1", [req.usuario.id]);
  res.json({ ok: true, torneos });
});

// ----- POST /api/organizador/torneos (se crea como borrador) -----

const crearTorneo = protegido("crearTorneo", async (req, res) => {
  const datos = await leerDatos(req.body);

  const [resultado] = await pool.query(
    `INSERT INTO torneos
       (organizador_id, juego_id, nombre, descripcion, modalidad, max_participantes, jugadores_por_equipo,
        inscripcion_inicio, inscripcion_fin, fecha_inicio, fecha_fin, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'borrador')`,
    [
      req.usuario.id, datos.juego_id, datos.nombre, datos.descripcion, datos.modalidad, datos.cupo,
      datos.jugadores_por_equipo, datos.inscripcion_inicio, datos.inscripcion_fin, datos.fecha_inicio, datos.fecha_fin,
    ]
  );

  const [torneo] = await consultarTorneos("t.id = ?", [resultado.insertId]);
  res.status(201).json({ ok: true, torneo });
});

// ----- PUT /api/organizador/torneos/:id -----
// Reglas: un torneo cancelado o finalizado no se edita; si ya empezó, solo la descripción y la fecha de fin;
// si ya tiene inscritos, no cambian el juego, la modalidad ni el tamaño del equipo, y el cupo no baja de los inscritos.

const actualizarTorneo = protegido("actualizarTorneo", async (req, res) => {
  const id = leerId(req);
  const datos = await leerDatos(req.body);

  await enTransaccion(async (conexion) => {
    // Se bloquea la fila: una inscripción que llegue a la vez espera a que termine la edición.
    const [filas] = await conexion.query(
      `SELECT t.estado, t.nombre, t.juego_id, t.modalidad, LEAST(t.max_participantes, 16) AS cupo, t.jugadores_por_equipo,
              DATE_FORMAT(t.inscripcion_inicio, '${FORMATO_FECHA}') AS inscripcion_inicio,
              DATE_FORMAT(t.inscripcion_fin, '${FORMATO_FECHA}') AS inscripcion_fin,
              DATE_FORMAT(t.fecha_inicio, '${FORMATO_FECHA}') AS fecha_inicio,
              DATE_FORMAT(NOW(), '${FORMATO_FECHA}') AS ahora,
              (NOW() >= t.fecha_inicio) AS iniciado,
              (SELECT COUNT(*) FROM inscripciones i WHERE i.torneo_id = t.id AND i.activo = 1) AS inscritos
       FROM torneos t
       WHERE t.id = ? AND t.organizador_id = ? AND t.activo = 1
       FOR UPDATE`,
      [id, req.usuario.id]
    );

    const actual = filas[0];
    if (!actual) throw new ErrorDeNegocio(404, "Ese torneo no existe.");

    if (["cancelado", "finalizado"].includes(actual.estado)) {
      throw new ErrorDeNegocio(409, "Este torneo ya no se puede editar.");
    }

    const publicado = actual.estado === "publicado";
    const inscritos = Number(actual.inscritos);

    if (publicado && actual.iniciado) {
      const sinCambios =
        datos.nombre === actual.nombre &&
        datos.juego_id === actual.juego_id &&
        datos.modalidad === actual.modalidad &&
        datos.cupo === actual.cupo &&
        datos.jugadores_por_equipo === actual.jugadores_por_equipo &&
        datos.inscripcion_inicio === actual.inscripcion_inicio &&
        datos.inscripcion_fin === actual.inscripcion_fin &&
        datos.fecha_inicio === actual.fecha_inicio;

      if (!sinCambios) {
        throw new ErrorDeNegocio(409, "El torneo ya empezó: solo puedes cambiar la descripción y la fecha de fin.");
      }
    } else {
      if (publicado && datos.fecha_inicio <= actual.ahora) {
        throw new ErrorDeNegocio(400, "La fecha de inicio de un torneo publicado debe ser posterior a este momento.");
      }

      if (inscritos > 0) {
        const cambiaFormato =
          datos.juego_id !== actual.juego_id ||
          datos.modalidad !== actual.modalidad ||
          datos.jugadores_por_equipo !== actual.jugadores_por_equipo;

        if (cambiaFormato) {
          throw new ErrorDeNegocio(409, "Ya hay inscritos: no se puede cambiar el juego, la modalidad ni el tamaño del equipo.");
        }
        if (datos.cupo < inscritos) {
          throw new ErrorDeNegocio(409, `El cupo no puede ser menor que los ${inscritos} inscritos.`);
        }
      }
    }

    await conexion.query(
      `UPDATE torneos
       SET nombre = ?, descripcion = ?, juego_id = ?, modalidad = ?, max_participantes = ?, jugadores_por_equipo = ?,
           inscripcion_inicio = ?, inscripcion_fin = ?, fecha_inicio = ?, fecha_fin = ?
       WHERE id = ?`,
      [
        datos.nombre, datos.descripcion, datos.juego_id, datos.modalidad, datos.cupo, datos.jugadores_por_equipo,
        datos.inscripcion_inicio, datos.inscripcion_fin, datos.fecha_inicio, datos.fecha_fin, id,
      ]
    );
  });

  const [torneo] = await consultarTorneos("t.id = ?", [id]);
  res.json({ ok: true, torneo });
});

// ----- POST /api/organizador/torneos/:id/publicar -----

const publicarTorneo = protegido("publicarTorneo", async (req, res) => {
  const id = leerId(req);

  const [filas] = await pool.query(
    "SELECT estado, (NOW() > inscripcion_fin) AS cerrada FROM torneos WHERE id = ? AND organizador_id = ? AND activo = 1",
    [id, req.usuario.id]
  );
  const torneo = filas[0];

  if (!torneo) throw new ErrorDeNegocio(404, "Ese torneo no existe.");
  if (torneo.estado === "publicado") throw new ErrorDeNegocio(409, "Este torneo ya está publicado.");
  if (torneo.estado !== "borrador") throw new ErrorDeNegocio(409, "Solo se pueden publicar los borradores.");
  if (torneo.cerrada) {
    throw new ErrorDeNegocio(409, "Las inscripciones de este torneo ya cerraron: edita las fechas antes de publicarlo.");
  }

  const [resultado] = await pool.query(
    "UPDATE torneos SET estado = 'publicado' WHERE id = ? AND estado = 'borrador'",
    [id]
  );
  if (resultado.affectedRows === 0) throw new ErrorDeNegocio(409, "Este torneo ya no es un borrador.");

  res.json({ ok: true });
});

// ----- POST /api/organizador/torneos/:id/cancelar -----
// Se cancela y se avisa a los inscritos (o a todos los miembros de los equipos inscritos).

const cancelarTorneo = protegido("cancelarTorneo", async (req, res) => {
  const id = leerId(req);

  await enTransaccion(async (conexion) => {
    const [filas] = await conexion.query(
      `SELECT t.nombre, t.estado
       FROM torneos t
       WHERE t.id = ? AND t.organizador_id = ? AND t.activo = 1
       FOR UPDATE`,
      [id, req.usuario.id]
    );
    const torneo = filas[0];

    if (!torneo) throw new ErrorDeNegocio(404, "Ese torneo no existe.");
    if (torneo.estado === "cancelado") throw new ErrorDeNegocio(409, "Este torneo ya está cancelado.");
    if (torneo.estado === "finalizado") {
      throw new ErrorDeNegocio(409, "Un torneo finalizado no se puede cancelar.");
    }

    await conexion.query("UPDATE torneos SET estado = 'cancelado' WHERE id = ?", [id]);

    await conexion.query(
      `INSERT INTO notificaciones (usuario_id, mensaje)
       SELECT x.usuario_id, ?
       FROM (
         SELECT i.usuario_id
         FROM inscripciones i
         WHERE i.torneo_id = ? AND i.activo = 1 AND i.usuario_id IS NOT NULL
         UNION
         SELECT em.usuario_id
         FROM inscripciones i
         JOIN equipo_miembros em ON em.equipo_id = i.equipo_id AND em.activo = 1
         WHERE i.torneo_id = ? AND i.activo = 1 AND i.equipo_id IS NOT NULL
       ) x`,
      [`El organizador canceló el torneo ${torneo.nombre}.`, id, id]
    );
  });

  res.json({ ok: true });
});



// ----- PUT /api/organizador/torneos/:id/partidos/:partidoId/resultado -----
// El organizador dueño del torneo puede registrar o corregir el marcador.
const guardarResultado = protegido("guardarResultado", async (req, res) => {
  const torneoId = leerId(req);
  const partidoId = Number(req.params.partidoId);
  if (!Number.isInteger(partidoId) || partidoId < 1) {
    throw new ErrorDeNegocio(400, "Id de partido no válido.");
  }

  const { puntaje_a: puntajeA, puntaje_b: puntajeB } = req.body || {};
  if (
    !Number.isInteger(puntajeA) || puntajeA < 0 || puntajeA > 65535 ||
    !Number.isInteger(puntajeB) || puntajeB < 0 || puntajeB > 65535
  ) {
    throw new ErrorDeNegocio(400, "Los marcadores deben ser números enteros entre 0 y 65535.");
  }

  const estado = await enTransaccion(async (conexion) => {
    const [torneos] = await conexion.query(
      `SELECT estado, calendario_generado_en
       FROM torneos
       WHERE id = ? AND organizador_id = ? AND activo = 1
       FOR UPDATE`,
      [torneoId, req.usuario.id]
    );
    const torneo = torneos[0];

    if (!torneo) throw new ErrorDeNegocio(404, "Ese torneo no existe o no te pertenece.");
    if (!["publicado", "finalizado"].includes(torneo.estado)) {
      throw new ErrorDeNegocio(409, "Este torneo no está disponible para registrar resultados.");
    }
    if (!torneo.calendario_generado_en) {
      throw new ErrorDeNegocio(409, "El calendario todavía no se ha generado.");
    }

    const [partidos] = await conexion.query(
      `SELECT id, inscripcion_a, inscripcion_b
       FROM partidos
       WHERE id = ? AND torneo_id = ?
       FOR UPDATE`,
      [partidoId, torneoId]
    );
    const partido = partidos[0];
    if (!partido) throw new ErrorDeNegocio(404, "Ese partido no pertenece a este torneo.");

    const [participantesActivos] = await conexion.query(
      `SELECT id
       FROM inscripciones
       WHERE torneo_id = ? AND activo = 1 AND id IN (?, ?)
       FOR UPDATE`,
      [torneoId, partido.inscripcion_a, partido.inscripcion_b]
    );
    if (participantesActivos.length !== 2) {
      throw new ErrorDeNegocio(409, "Uno de los participantes ya no está activo en este torneo.");
    }

    const ganadorId =
      puntajeA > puntajeB ? partido.inscripcion_a :
      puntajeB > puntajeA ? partido.inscripcion_b : null;

    await conexion.query(
      `UPDATE partidos
       SET puntaje_a = ?, puntaje_b = ?, ganador_id = ?, jugado = 1
       WHERE id = ? AND torneo_id = ?`,
      [puntajeA, puntajeB, ganadorId, partidoId, torneoId]
    );

    const [pendientes] = await conexion.query(
      "SELECT COUNT(*) AS total FROM partidos WHERE torneo_id = ? AND jugado = 0",
      [torneoId]
    );
    const finalizado = Number(pendientes[0].total) === 0;

    await conexion.query(
      "UPDATE torneos SET estado = ? WHERE id = ?",
      [finalizado ? "finalizado" : "publicado", torneoId]
    );

    return finalizado;
  });

  res.json({
    ok: true,
    mensaje: estado ? "Resultado guardado. El torneo ha finalizado." : "Resultado guardado correctamente.",
    finalizado: estado,
  });
});

module.exports = {
  exigirOrganizador, obtenerResumen, listarTorneos, crearTorneo, actualizarTorneo,
  publicarTorneo, cancelarTorneo, guardarResultado,
};