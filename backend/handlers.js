const pool = require("./database/conexion");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const { CARPETA_SUBIDAS } = require("./subidas");

const URL_BASE = process.env.URL_BASE || "http://localhost:3000";

// En la BD se guarda "/uploads/archivo.jpg"; al frontend se le entrega la dirección completa.
function urlPublica(ruta) {
  return ruta ? `${URL_BASE}${ruta}` : null;
}

// Borra del disco una imagen subida antes (si no existe, no pasa nada).
function borrarArchivoSubido(ruta) {
  if (!ruta || !ruta.startsWith("/uploads/")) return;
  fs.unlink(path.join(CARPETA_SUBIDAS, path.basename(ruta)), () => {});
}

function crearToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

async function obtenerRoles(req, res) {
  try {
    const [roles] = await pool.query("SELECT id, nombre FROM roles ORDER BY id");
    res.json(roles);
  } catch (error) {
    console.error("Error al consultar los roles:", error.message);
    res.status(500).json({ mensaje: "Error al consultar los roles." });
  }
}

async function registrarUsuario(req, res) {
  try {
    const { nick, correo, contrasena } = req.body;

    if (!nick || !correo || !contrasena) {
      return res.status(400).json({ ok: false, mensaje: "Faltan datos." });
    }

    const nickLimpio = nick.trim();
    const correoLimpio = correo.trim().toLowerCase();

    if (nickLimpio.length === 0) {
      return res.status(400).json({ ok: false, mensaje: "El nombre de usuario no puede estar vacío." });
    }
    if (contrasena.length < 8) {
      return res.status(400).json({ ok: false, mensaje: "La contraseña debe tener 8 o más caracteres." });
    }

    const [repetidos] = await pool.query(
      "SELECT nombre_usuario FROM usuarios WHERE nombre_usuario = ? OR correo = ?",
      [nickLimpio, correoLimpio]
    );
    if (repetidos.length > 0) {
      const nickRepetido = repetidos.some(
        (fila) => fila.nombre_usuario.toLowerCase() === nickLimpio.toLowerCase()
      );
      return res.status(409).json({
        ok: false,
        mensaje: nickRepetido ? "Ese nombre de usuario ya está en uso." : "Ese correo ya está registrado.",
      });
    }

    const hash = await bcrypt.hash(contrasena, 10);
    const [resultado] = await pool.query(
      "INSERT INTO usuarios (nombre_usuario, correo, contrasena_hash) VALUES (?, ?, ?)",
      [nickLimpio, correoLimpio, hash]
    );

    res.status(201).json({
      ok: true,
      token: crearToken(resultado.insertId),
      cuenta: { nick: nickLimpio, correo: correoLimpio, rol: "jugador", foto: null, banner: null },
    });

  } catch (error) {
    console.error("Error al registrar usuario:", error);
    return res.status(500).json({ ok: false, mensaje: "Error interno del servidor." });
  }
}

async function iniciarSesion(req, res) {
  try {
    const { correo, contrasena } = req.body;

    if (!correo || !contrasena) {
      return res.status(400).json({ ok: false, mensaje: "Faltan datos." });
    }

    const [filas] = await pool.query(
      `SELECT u.id, u.nombre_usuario, u.correo, u.contrasena_hash, u.foto_url, u.banner_url, u.activo, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.correo = ?`,
      [correo.trim().toLowerCase()]
    );

    const usuario = filas[0];
    const coincide = usuario && (await bcrypt.compare(contrasena, usuario.contrasena_hash));

    if (!coincide) {
      return res.status(401).json({ ok: false, mensaje: "Correo o contraseña incorrectos." });
    }
    if (!usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta está desactivada." });
    }

    res.json({
      ok: true,
      token: crearToken(usuario.id),
      cuenta: {
        nick: usuario.nombre_usuario,
        correo: usuario.correo,
        rol: usuario.rol,
        foto: urlPublica(usuario.foto_url),
        banner: urlPublica(usuario.banner_url),
      },
    });
  } catch (error) {
    console.error("Error al iniciar sesión:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function obtenerMiCuenta(req, res) {
  try {
    const [filas] = await pool.query(
      `SELECT u.nombre_usuario, u.correo, u.foto_url, u.banner_url, u.activo, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.id = ?`,
      [req.usuario.id]
    );

    const usuario = filas[0];
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    res.json({
      ok: true,
      cuenta: {
        nick: usuario.nombre_usuario,
        correo: usuario.correo,
        rol: usuario.rol,
        foto: urlPublica(usuario.foto_url),
        banner: urlPublica(usuario.banner_url),
      },
    });
  } catch (error) {
    console.error("Error al obtener la cuenta:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function obtenerJuegos(req, res) {
  try {
    const [juegos] = await pool.query(
      `SELECT id, clave, nombre, categoria, imagen_url AS imagen
       FROM juegos
       WHERE activo = 1
       ORDER BY id`
    );
    res.json(juegos);
  } catch (error) {
    console.error("Error al consultar los juegos:", error.message);
    res.status(500).json({ mensaje: "Error al consultar los juegos." });
  }
}

async function obtenerTorneos(req, res) {
  try {
    const [torneos] = await pool.query(
      `SELECT
         t.id,
         t.juego_id,
         t.nombre,
         t.modalidad,
         COALESCE(t.jugadores_por_equipo, 1) AS tamano_equipo,
         t.max_participantes AS cupo_equipos,
         (SELECT COUNT(*) FROM inscripciones i WHERE i.torneo_id = t.id AND i.activo = 1) AS equipos_inscritos,
         DATE_FORMAT(t.fecha_inicio, '%Y-%m-%d') AS inicia_en,
         CASE
           WHEN t.estado = 'finalizado' OR (t.fecha_fin IS NOT NULL AND NOW() > t.fecha_fin) THEN 'finalizado'
           WHEN NOW() >= t.fecha_inicio THEN 'en_curso'
           ELSE 'abierto'
         END AS estado
       FROM torneos t
       WHERE t.activo = 1 AND t.estado IN ('publicado', 'finalizado')
       ORDER BY t.fecha_inicio`
    );
    res.json(torneos);
  } catch (error) {
    console.error("Error al consultar los torneos:", error.message);
    res.status(500).json({ mensaje: "Error al consultar los torneos." });
  }
}

async function obtenerTorneoPorId(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "ID de torneo inválido."
      });
    }

    // 1. Información general del torneo y del videojuego.
    const [filas] = await pool.query(
      `SELECT
        t.id,
        t.nombre,
        t.descripcion,
        t.modalidad,
        COALESCE(t.jugadores_por_equipo, 1) AS tamano_equipo,
        t.max_participantes AS cupo_equipos,
        DATE_FORMAT(t.inscripcion_inicio, '%Y-%m-%d') AS inscripcion_abre_en,
        DATE_FORMAT(t.inscripcion_fin, '%Y-%m-%d') AS inscripcion_cierra_en,
        DATE_FORMAT(t.fecha_inicio, '%Y-%m-%d') AS inicia_en,
        DATE_FORMAT(t.fecha_fin, '%Y-%m-%d') AS termina_en,
        t.indicaciones,
        t.estado,
        u.nombre_usuario AS organizador,
        j.id AS juego_id,
        j.nombre AS juego_nombre,
        j.clave AS juego_clave,
        j.categoria AS juego_categoria,
        j.imagen_url AS juego_imagen,
        (
          SELECT COUNT(*)
          FROM inscripciones i
          WHERE i.torneo_id = t.id AND i.activo = 1
        ) AS equipos_inscritos
      FROM torneos t
      JOIN juegos j ON j.id = t.juego_id
      JOIN usuarios u ON u.id = t.organizador_id
      WHERE t.id = ? AND t.activo = 1
      LIMIT 1`,
      [id]
    );

    if (filas.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "No se encontró el torneo."
      });
    }

    const torneo = filas[0];

    // 2. Participantes inscritos y sus integrantes.
    const [filasParticipantes] = await pool.query(
      `SELECT
        i.id AS inscripcion_id,
        i.equipo_id,
        i.usuario_id,
        COALESCE(e.nombre, u.nombre_usuario) AS participante,
        miembro.nombre_usuario AS integrante
      FROM inscripciones i
      LEFT JOIN equipos e ON e.id = i.equipo_id
      LEFT JOIN usuarios u ON u.id = i.usuario_id
      LEFT JOIN equipo_miembros em
        ON em.equipo_id = e.id AND em.activo = 1
      LEFT JOIN usuarios miembro ON miembro.id = em.usuario_id
      WHERE i.torneo_id = ? AND i.activo = 1
      ORDER BY i.id, em.unido_en`,
      [id]
    );

    const mapaParticipantes = new Map();

    filasParticipantes.forEach((fila) => {
      if (!mapaParticipantes.has(fila.inscripcion_id)) {
        mapaParticipantes.set(fila.inscripcion_id, {
          nombre: fila.participante,
          jugadores: []
        });
      }

      const participante = mapaParticipantes.get(fila.inscripcion_id);

      const integrante = fila.integrante || fila.participante;

      if (integrante && !participante.jugadores.includes(integrante)) {
        participante.jugadores.push(integrante);
      }
    });

    const participantes = [...mapaParticipantes.values()];

    // 3. Partidos y resultados.
    const [partidosBD] = await pool.query(
      `SELECT
        p.id,
        p.torneo_id,
        p.ronda AS jornada,
        DATE_FORMAT(p.fecha_hora, '%Y-%m-%d') AS fecha,
        DATE_FORMAT(p.fecha_hora, '%H:%i') AS hora,
        COALESCE(ea.nombre, ua.nombre_usuario) AS local,
        COALESCE(eb.nombre, ub.nombre_usuario) AS visitante,
        p.puntaje_a AS goles_local,
        p.puntaje_b AS goles_visitante
      FROM partidos p
      JOIN inscripciones ia ON ia.id = p.inscripcion_a
      JOIN inscripciones ib ON ib.id = p.inscripcion_b
      LEFT JOIN equipos ea ON ea.id = ia.equipo_id
      LEFT JOIN usuarios ua ON ua.id = ia.usuario_id
      LEFT JOIN equipos eb ON eb.id = ib.equipo_id
      LEFT JOIN usuarios ub ON ub.id = ib.usuario_id
      WHERE p.torneo_id = ?
      ORDER BY p.fecha_hora`,
      [id]
    );

    const partidos = partidosBD.map((partido) => ({
      ...partido,
      jornada: partido.jornada || "Por definir"
    }));

    res.json({
      ok: true,
      torneo,
      juego: {
        id: torneo.juego_id,
        nombre: torneo.juego_nombre,
        clave: torneo.juego_clave,
        categoria: torneo.juego_categoria,
        imagen: torneo.juego_imagen
      },
      participantes,
      partidos
    });

  } catch (error) {
    console.error("Error al consultar el torneo:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al consultar el torneo."
    });
  }
}

async function actualizarMiCuenta(req, res) {
  try {
    const nick = (req.body.nick || "").trim();

    if (nick.length === 0) {
      return res.status(400).json({ ok: false, mensaje: "El nombre de usuario no puede estar vacío." });
    }
    if (nick.length > 30) {
      return res.status(400).json({ ok: false, mensaje: "El nombre de usuario no puede pasar de 30 caracteres." });
    }

    // La cuenta que hace la petición: sale del token, nunca del cuerpo de la petición.
    const [filas] = await pool.query(
      `SELECT u.correo, u.foto_url, u.banner_url, u.activo, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.id = ?`,
      [req.usuario.id]
    );
    const actual = filas[0];
    if (!actual || !actual.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    // Otro usuario (no yo) con el mismo nombre.
    const [repetidos] = await pool.query(
      "SELECT id FROM usuarios WHERE nombre_usuario = ? AND id <> ?",
      [nick, req.usuario.id]
    );
    if (repetidos.length > 0) {
      return res.status(409).json({ ok: false, mensaje: "Ese nombre de usuario ya está en uso." });
    }

    await pool.query("UPDATE usuarios SET nombre_usuario = ? WHERE id = ?", [nick, req.usuario.id]);

    res.json({
      ok: true,
      cuenta: {
        nick,
        correo: actual.correo,
        rol: actual.rol,
        foto: urlPublica(actual.foto_url),
        banner: urlPublica(actual.banner_url),
      },
    });
  } catch (error) {
    // Por si dos personas eligen el mismo nombre en el mismo instante.
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ ok: false, mensaje: "Ese nombre de usuario ya está en uso." });
    }
    console.error("Error al actualizar la cuenta:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function cambiarMiContrasena(req, res) {
  try {
    const { actual, nueva } = req.body;

    if (typeof actual !== "string" || typeof nueva !== "string" || !actual || !nueva) {
      return res.status(400).json({ ok: false, mensaje: "Faltan datos." });
    }
    if (nueva.length < 8) {
      return res.status(400).json({ ok: false, mensaje: "La nueva contraseña debe tener 8 o más caracteres." });
    }
    if (nueva.length > 72) {
      return res.status(400).json({ ok: false, mensaje: "La nueva contraseña no puede pasar de 72 caracteres." });
    }

    const [filas] = await pool.query(
      "SELECT contrasena_hash, activo FROM usuarios WHERE id = ?",
      [req.usuario.id]
    );
    const usuario = filas[0];
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    const coincide = await bcrypt.compare(actual, usuario.contrasena_hash);
    if (!coincide) {
      // Es 400 y no 401 a propósito: un 401 cerraría la sesión del usuario en el frontend.
      return res.status(400).json({ ok: false, mensaje: "La contraseña actual no es correcta." });
    }

    const hash = await bcrypt.hash(nueva, 10);
    await pool.query("UPDATE usuarios SET contrasena_hash = ? WHERE id = ?", [hash, req.usuario.id]);

    res.json({ ok: true });
  } catch (error) {
    console.error("Error al cambiar la contraseña:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// Busca la cuenta completa de quien hace la petición.
async function leerCuentaCompleta(id) {
  const [filas] = await pool.query(
    `SELECT u.nombre_usuario, u.correo, u.foto_url, u.banner_url, u.activo, r.nombre AS rol
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     WHERE u.id = ?`,
    [id]
  );
  return filas[0];
}

function armarCuenta(usuario) {
  return {
    nick: usuario.nombre_usuario,
    correo: usuario.correo,
    rol: usuario.rol,
    foto: urlPublica(usuario.foto_url),
    banner: urlPublica(usuario.banner_url),
  };
}

// Crea el manejador que cambia la foto ("foto_url") o el banner ("banner_url").
// El nombre de la columna lo fijamos nosotros, nunca viene del usuario.
function crearCambioDeImagen(columna) {
  return async (req, res) => {
    const archivoNuevo = req.file ? `/uploads/${req.file.filename}` : null;
    try {
      if (!archivoNuevo) {
        return res.status(400).json({ ok: false, mensaje: "Debes enviar una imagen JPG, PNG o WebP." });
      }

      const usuario = await leerCuentaCompleta(req.usuario.id);
      if (!usuario || !usuario.activo) {
        borrarArchivoSubido(archivoNuevo);
        return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
      }

      const anterior = usuario[columna];
      await pool.query(`UPDATE usuarios SET ${columna} = ? WHERE id = ?`, [archivoNuevo, req.usuario.id]);
      borrarArchivoSubido(anterior);

      usuario[columna] = archivoNuevo;
      res.json({ ok: true, cuenta: armarCuenta(usuario) });
    } catch (error) {
      borrarArchivoSubido(archivoNuevo);
      console.error("Error al cambiar la imagen:", error.message);
      res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
    }
  };
}

// Crea el manejador que quita la foto o el banner (los deja en NULL).
function crearQuitarImagen(columna) {
  return async (req, res) => {
    try {
      const usuario = await leerCuentaCompleta(req.usuario.id);
      if (!usuario || !usuario.activo) {
        return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
      }

      await pool.query(`UPDATE usuarios SET ${columna} = NULL WHERE id = ?`, [req.usuario.id]);
      borrarArchivoSubido(usuario[columna]);

      usuario[columna] = null;
      res.json({ ok: true, cuenta: armarCuenta(usuario) });
    } catch (error) {
      console.error("Error al quitar la imagen:", error.message);
      res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
    }
  };
}

const subirFoto = crearCambioDeImagen("foto_url");
const subirBanner = crearCambioDeImagen("banner_url");
const quitarFoto = crearQuitarImagen("foto_url");
const quitarBanner = crearQuitarImagen("banner_url");

async function desactivarMiCuenta(req, res) {
  try {
    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    // Evita quedarse sin administradores: el último admin activo no puede desactivarse.
    if (usuario.rol === "admin") {
      const [admins] = await pool.query(
        `SELECT COUNT(*) AS total
         FROM usuarios u
         JOIN roles r ON r.id = u.rol_id
         WHERE r.nombre = 'admin' AND u.activo = 1`
      );
      if (admins[0].total <= 1) {
        return res.status(400).json({
          ok: false,
          mensaje: "Eres el único administrador activo. Asigna otro administrador antes de desactivar tu cuenta.",
        });
      }
    }

    await pool.query("UPDATE usuarios SET activo = 0 WHERE id = ?", [req.usuario.id]);
    res.json({ ok: true });
  } catch (error) {
    console.error("Error al desactivar la cuenta:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function crearSolicitudOrganizador(req, res) {
  const MENSAJE_PENDIENTE = "Ya tienes una solicitud pendiente. Espera a que sea revisada.";

  try {
    const mensaje = typeof req.body.mensaje === "string" ? req.body.mensaje.trim() : "";

    if (!mensaje) {
      return res.status(400).json({ ok: false, mensaje: "Escribe un mensaje para explicar tu solicitud." });
    }
    if (mensaje.length > 1000) {
      return res.status(400).json({ ok: false, mensaje: "El mensaje no puede pasar de 1000 caracteres." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }
    // Es 403 y no 401 a propósito: un 401 cerraría la sesión en el frontend.
    if (usuario.rol !== "jugador") {
      return res.status(403).json({ ok: false, mensaje: "Solo las cuentas de jugador pueden solicitar el rol de organizador." });
    }

    const [pendientes] = await pool.query(
      "SELECT id FROM solicitudes_organizador WHERE usuario_id = ? AND estado = 'pendiente'",
      [req.usuario.id]
    );
    if (pendientes.length > 0) {
      return res.status(409).json({ ok: false, mensaje: MENSAJE_PENDIENTE });
    }

    await pool.query(
      "INSERT INTO solicitudes_organizador (usuario_id, mensaje) VALUES (?, ?)",
      [req.usuario.id, mensaje]
    );

    res.status(201).json({ ok: true, solicitud: { estado: "pendiente", mensaje } });
  } catch (error) {
    // Dos envíos en el mismo instante: el UNIQUE de la tabla es la última barrera.
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ ok: false, mensaje: MENSAJE_PENDIENTE });
    }
    console.error("Error al crear la solicitud:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// Devuelve la solicitud más reciente de quien pregunta (o null si nunca ha pedido el rol).
async function obtenerMiSolicitud(req, res) {
  try {
    const [filas] = await pool.query(
      `SELECT id, mensaje, estado, respuesta,
              DATE_FORMAT(creada_en, '%Y-%m-%d %H:%i:%s') AS creada_en,
              DATE_FORMAT(revisada_en, '%Y-%m-%d %H:%i:%s') AS revisada_en
       FROM solicitudes_organizador
       WHERE usuario_id = ?
       ORDER BY id DESC
       LIMIT 1`,
      [req.usuario.id]
    );

    res.json({ ok: true, solicitud: filas[0] || null });
  } catch (error) {
    console.error("Error al consultar la solicitud:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

module.exports = { 
  obtenerRoles, registrarUsuario, iniciarSesion, obtenerMiCuenta, obtenerJuegos, 
  obtenerTorneos, obtenerTorneoPorId, actualizarMiCuenta, cambiarMiContrasena, subirFoto, quitarFoto,
  subirBanner, quitarBanner, desactivarMiCuenta,crearSolicitudOrganizador, obtenerMiSolicitud
};