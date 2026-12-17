
// Conexión a la base de datos.
const pool = require('./database/conexion');

const URL_BASE = process.env.URL_BASE || 'http://localhost:3000';

const urlPublica = (ruta) => ruta ? `${URL_BASE}${ruta}` : null;

// Comprueba el rol directamente en la BD; no confía en datos enviados por el navegador.
async function exigirAdmin(req, res, next) {
  try {
    const [filas] = await pool.query(
      `SELECT u.activo, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.id = ?
       LIMIT 1`,
      [req.usuario.id]
    );

    if (!filas[0] || !filas[0].activo) {
      return res.status(403).json({
        ok: false,
        mensaje: "La cuenta no está disponible."
      });
    }

    if (filas[0].rol !== "admin") {
      return res.status(403).json({
        ok: false,
        mensaje: "No tienes permisos para acceder al panel administrativo."
      });
    }

    next();
  } catch (error) {
    console.error("Error al verificar permisos administrativos:", error.message);

    res.status(500).json({
      ok: false,
      mensaje: "No se pudieron verificar los permisos."
    });
  }
}

// Obtiene los datos generales del panel administrativo.
async function obtenerResumen(req, res) {
  try {
    const [[u]] = await pool.query(
      'SELECT COUNT(*) usuarios, SUM(rol.nombre="jugador") jugadores, SUM(rol.nombre="organizador") organizadores, SUM(rol.nombre="admin") administradores FROM usuarios JOIN roles rol ON rol.id=usuarios.rol_id'
    );

    const [[e]] = await pool.query(
      'SELECT COUNT(*) equipos FROM equipos'
    );

    const [[t]] = await pool.query(
      'SELECT COUNT(*) torneos FROM torneos'
    );

    const [[s]] = await pool.query(
      "SELECT COUNT(*) solicitudes, SUM(estado <> 'pendiente') solicitudes_atendidas FROM solicitudes_organizador"
    );

    const [[m]] = await pool.query(
      'SELECT COUNT(*) miembros FROM equipo_miembros WHERE activo=1'
    );

    const [[i]] = await pool.query(
      'SELECT COUNT(*) inscripciones FROM inscripciones WHERE activo=1'
    );

    res.json({
      ok: true,
      resumen: {
        ...u,
        ...e,
        ...t,
        ...s,
        ...m,
        ...i
      }
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudo calcular el resumen.'
    });
  }
}

// Obtiene las estadísticas según el rango de fechas seleccionado.
async function obtenerEstadisticas(req, res) {
  const { desde, hasta } = req.query || {};

  const validaFecha = v => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);

  if (
    !validaFecha(desde) ||
    !validaFecha(hasta) ||
    (desde && hasta && desde > hasta)
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Selecciona un rango de fechas válido.'
    });
  }

  const condicion = (col) => {
    const partes = [];
    const params = [];

    if (desde) {
      partes.push(`${col} >= ?`);
      params.push(`${desde} 00:00:00`);
    }

    if (hasta) {
      partes.push(`${col} < DATE_ADD(?, INTERVAL 1 DAY)`);
      params.push(hasta);
    }

    return {
      sql: partes.length ? ` WHERE ${partes.join(' AND ')}` : '',
      params
    };
  };

  try {
    const cu = condicion('u.creado_en');
    const cm = condicion('em.unido_en');
    const ci = condicion('i.inscrito_en');
    const cs = condicion('s.revisada_en');

    const [[usuarios]] = await pool.query(
      `SELECT
        SUM(r.nombre='jugador') jugadores,
        SUM(r.nombre='organizador') organizadores,
        SUM(r.nombre='admin') administradores
       FROM usuarios u
       JOIN roles r ON r.id=u.rol_id${cu.sql}`,
      cu.params
    );

    const [[miembros]] = await pool.query(
      `SELECT COUNT(*) miembros
       FROM equipo_miembros em
       WHERE em.activo=1${cm.sql ? cm.sql.replace(' WHERE ', ' AND ') : ''}`,
      cm.params
    );

    const [[inscripciones]] = await pool.query(
      `SELECT COUNT(*) inscripciones
       FROM inscripciones i
       WHERE i.activo=1${ci.sql ? ci.sql.replace(' WHERE ', ' AND ') : ''}`,
      ci.params
    );

    const filtroSolicitudes = cs.sql
      ? cs.sql.replace(' WHERE ', ' AND ')
      : '';

    const [[solicitudes]] = await pool.query(
      `SELECT COUNT(*) solicitudes_atendidas
       FROM solicitudes_organizador s
       WHERE s.estado<>'pendiente'${filtroSolicitudes}`,
      cs.params
    );

    res.json({
      ok: true,
      estadisticas: {
        jugadores: usuarios.jugadores || 0,
        organizadores: usuarios.organizadores || 0,
        administradores: usuarios.administradores || 0,
        miembros: miembros.miembros || 0,
        inscripciones: inscripciones.inscripciones || 0,
        solicitudes_atendidas: solicitudes.solicitudes_atendidas || 0
      }
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudieron calcular las estadísticas.'
    });
  }
}

// Consulta los usuarios registrados.
async function obtenerUsuarios(req, res) {
  try {
    const [usuarios] = await pool.query(
      `SELECT
        u.id,
        u.nombre_usuario,
        u.correo,
        u.foto_url,
        u.activo,
        u.creado_en,
        r.nombre rol
       FROM usuarios u
       JOIN roles r ON r.id=u.rol_id
       ORDER BY u.creado_en DESC`
    );

    res.json({
      ok: true,
      usuarios: usuarios.map(u => ({
        ...u,
        foto: urlPublica(u.foto_url)
      }))
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudieron consultar los usuarios.'
    });
  }
}

// Actualiza los datos de un usuario.
async function actualizarUsuario(req, res) {
  const id = Number(req.params.id);
  const { nombre_usuario, correo, rol, activo } = req.body || {};

  if (
    !Number.isInteger(id) ||
    id < 1 ||
    !nombre_usuario?.trim() ||
    !correo?.trim() ||
    !['jugador', 'organizador', 'admin'].includes(rol) ||
    ![0, 1].includes(Number(activo))
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Revisa los datos del usuario.'
    });
  }

  if (id === Number(req.usuario.id) && Number(activo) !== 1) {
    return res.status(400).json({
      ok: false,
      mensaje: 'No puedes desactivar tu propia cuenta.'
    });
  }

  try {
    const [roles] = await pool.query(
      'SELECT id FROM roles WHERE nombre=?',
      [rol]
    );

    if (!roles[0]) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El rol seleccionado no existe.'
      });
    }

    const [dup] = await pool.query(
      'SELECT id FROM usuarios WHERE (nombre_usuario=? OR correo=?) AND id<>?',
      [
        nombre_usuario.trim(),
        correo.trim().toLowerCase(),
        id
      ]
    );

    if (dup.length) {
      return res.status(409).json({
        ok: false,
        mensaje: 'El nombre de usuario o correo ya está registrado.'
      });
    }

    await pool.query(
      'UPDATE usuarios SET nombre_usuario=?,correo=?,rol_id=?,activo=? WHERE id=?',
      [
        nombre_usuario.trim(),
        correo.trim().toLowerCase(),
        roles[0].id,
        Number(activo),
        id
      ]
    );

    res.json({
      ok: true,
      mensaje: 'Usuario actualizado correctamente.'
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudo actualizar el usuario.'
    });
  }
}

// Consulta los torneos para el panel administrativo.
async function obtenerTorneosAdmin(req, res) {
  try {
    const [torneos] = await pool.query(
      `SELECT
        t.id,
        t.nombre,
        t.descripcion,
        t.modalidad,
        t.max_participantes,
        t.jugadores_por_equipo,
        t.inscripcion_inicio,
        t.inscripcion_fin,
        t.fecha_inicio,
        t.fecha_fin,
        t.indicaciones,
        t.estado,
        t.activo,
        j.nombre juego,
        u.nombre_usuario organizador,
        (
          SELECT COUNT(*)
          FROM inscripciones i
          WHERE i.torneo_id=t.id AND i.activo=1
        ) inscritos
       FROM torneos t
       JOIN juegos j ON j.id=t.juego_id
       JOIN usuarios u ON u.id=t.organizador_id
       ORDER BY t.creado_en DESC`
    );

    res.json({
      ok: true,
      torneos
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudieron consultar los torneos.'
    });
  }
}

// Actualiza los datos de un torneo.
async function actualizarTorneo(req, res) {
  const id = Number(req.params.id);

  const {
    nombre,
    descripcion,
    modalidad,
    max_participantes,
    jugadores_por_equipo,
    inscripcion_inicio,
    inscripcion_fin,
    fecha_inicio,
    fecha_fin,
    indicaciones,
    estado,
    activo
  } = req.body || {};

  const cupo = Number(max_participantes);

  if (
    !Number.isInteger(id) ||
    id < 1 ||
    !nombre?.trim() ||
    !['individual', 'equipos'].includes(modalidad) ||
    !Number.isInteger(cupo) ||
    cupo < 1 ||
    !['borrador', 'publicado', 'cancelado', 'finalizado'].includes(estado) ||
    ![0, 1].includes(Number(activo)) ||
    !inscripcion_inicio ||
    !inscripcion_fin ||
    !fecha_inicio ||
    new Date(inscripcion_inicio) >= new Date(inscripcion_fin) ||
    new Date(inscripcion_fin) > new Date(fecha_inicio)
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Revisa el nombre, modalidad, cupo, estado y fechas del torneo.'
    });
  }

  try {
    const [r] = await pool.query(
      `UPDATE torneos
       SET nombre=?,
           descripcion=?,
           modalidad=?,
           max_participantes=?,
           jugadores_por_equipo=?,
           inscripcion_inicio=?,
           inscripcion_fin=?,
           fecha_inicio=?,
           fecha_fin=?,
           indicaciones=?,
           estado=?,
           activo=?
       WHERE id=?`,
      [
        nombre.trim(),
        descripcion || null,
        modalidad,
        cupo,
        modalidad === 'equipos' ? (Number(jugadores_por_equipo) || null) : null,
        inscripcion_inicio,
        inscripcion_fin,
        fecha_inicio,
        fecha_fin || null,
        indicaciones || null,
        estado,
        Number(activo),
        id
      ]
    );

    if (!r.affectedRows) {
      return res.status(404).json({
        ok: false,
        mensaje: 'No se encontró el torneo.'
      });
    }

    res.json({
      ok: true,
      mensaje: 'Torneo actualizado correctamente.'
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudo actualizar el torneo.'
    });
  }
}

// Consulta los equipos para el panel administrativo.
async function obtenerEquiposAdmin(req, res) {
  try {
    const [equipos] = await pool.query(
      `SELECT
        e.id,
        e.nombre,
        e.logo_url,
        e.banner_url,
        e.activo,
        e.creado_en,
        COUNT(
          CASE
            WHEN em.activo=1 AND u.activo=1 THEN 1
          END
        ) miembros,
        MAX(
          CASE
            WHEN em.es_lider=1 AND em.activo=1 THEN u.nombre_usuario
          END
        ) lider
       FROM equipos e
       LEFT JOIN equipo_miembros em ON em.equipo_id=e.id
       LEFT JOIN usuarios u ON u.id=em.usuario_id
       GROUP BY e.id
       ORDER BY e.creado_en DESC`
    );

    res.json({
      ok: true,
      equipos: equipos.map(e => ({
        ...e,
        logo: urlPublica(e.logo_url),
        banner: urlPublica(e.banner_url)
      }))
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudieron consultar los equipos.'
    });
  }
}

// Actualiza los datos de un equipo.
async function actualizarEquipo(req, res) {
  const id = Number(req.params.id);
  const { nombre, activo } = req.body || {};

  if (
    !Number.isInteger(id) ||
    id < 1 ||
    !nombre?.trim() ||
    ![0, 1].includes(Number(activo))
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Revisa los datos del equipo.'
    });
  }

  try {
    const [r] = await pool.query(
      'UPDATE equipos SET nombre=?,activo=? WHERE id=?',
      [
        nombre.trim(),
        Number(activo),
        id
      ]
    );

    if (!r.affectedRows) {
      return res.status(404).json({
        ok: false,
        mensaje: 'No se encontró el equipo.'
      });
    }

    res.json({
      ok: true,
      mensaje: 'Equipo actualizado correctamente.'
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe un equipo con ese nombre.'
      });
    }

    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudo actualizar el equipo.'
    });
  }
}

// Consulta las solicitudes de organizador.
async function obtenerSolicitudes(req, res) {
  try {
    const [solicitudes] = await pool.query(
      `SELECT
        s.id,
        s.mensaje,
        s.estado,
        s.creada_en,
        u.nombre_usuario,
        u.correo
       FROM solicitudes_organizador s
       JOIN usuarios u ON u.id=s.usuario_id
       ORDER BY s.creada_en DESC`
    );

    res.json({
      ok: true,
      solicitudes
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudieron consultar las solicitudes.'
    });
  }
}

// Aprueba o rechaza una solicitud de organizador.
async function resolverSolicitud(req, res) {
  const id = Number(req.params.id);
  const { estado } = req.body || {};

  if (
    !Number.isInteger(id) ||
    !['aprobada', 'rechazada'].includes(estado)
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Estado de solicitud no válido.'
    });
  }

  const c = await pool.getConnection();

  try {
    await c.beginTransaction();

    const [rows] = await c.query(
      'SELECT usuario_id,estado FROM solicitudes_organizador WHERE id=? FOR UPDATE',
      [id]
    );

    if (!rows[0]) {
      await c.rollback();

      return res.status(404).json({
        ok: false,
        mensaje: 'No se encontró la solicitud.'
      });
    }

    if (rows[0].estado !== 'pendiente') {
      await c.rollback();

      return res.status(409).json({
        ok: false,
        mensaje: 'Esta solicitud ya fue atendida.'
      });
    }

    await c.query(
      'UPDATE solicitudes_organizador SET estado=?,revisada_por=?,revisada_en=NOW() WHERE id=?',
      [
        estado,
        req.usuario.id,
        id
      ]
    );

    if (estado === 'aprobada') {
      await c.query(
        "UPDATE usuarios SET rol_id=(SELECT id FROM roles WHERE nombre='organizador') WHERE id=?",
        [rows[0].usuario_id]
      );
    }

    await c.commit();

    res.json({
      ok: true,
      mensaje: estado === 'aprobada'
        ? 'Solicitud aprobada.'
        : 'Solicitud rechazada.'
    });
  } catch (error) {
    await c.rollback();

    console.error(error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudo resolver la solicitud.'
    });
  } finally {
    c.release();
  }
}

// Exportación de las funciones del panel administrativo.
module.exports = {
  obtenerResumen, obtenerEstadisticas, obtenerUsuarios, actualizarUsuario, obtenerTorneosAdmin,
  actualizarTorneo, obtenerEquiposAdmin, actualizarEquipo, obtenerSolicitudes, resolverSolicitud,
  exigirAdmin
};
