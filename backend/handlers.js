const pool = require("./database/conexion");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const { CARPETA_SUBIDAS } = require("./subidas");

const URL_BASE = process.env.URL_BASE || "http://localhost:3000";

// Error esperado dentro de una transacción: se convierte en una respuesta con su estado.
class ErrorDeNegocio extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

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

async function traspasarLiderazgos(conexion, usuarioId) {
  const [liderados] = await conexion.query(
    `SELECT e.id AS equipo_id, e.nombre
     FROM equipo_miembros em
     JOIN equipos e ON e.id = em.equipo_id
     WHERE em.usuario_id = ? AND em.es_lider = 1 AND em.activo = 1 AND e.activo = 1`,
    [usuarioId]
  );

  for (const equipo of liderados) {
    const [sucesores] = await conexion.query(
      `SELECT em.usuario_id
       FROM equipo_miembros em
       JOIN usuarios u ON u.id = em.usuario_id
       WHERE em.equipo_id = ? AND em.activo = 1 AND u.activo = 1 AND em.usuario_id <> ?
       ORDER BY em.unido_en, em.usuario_id
       LIMIT 1`,
      [equipo.equipo_id, usuarioId]
    );

    if (sucesores.length === 0) {
      await conexion.query("UPDATE equipos SET activo = 0 WHERE id = ?", [equipo.equipo_id]);
      await retirarEquipoDeTorneosActivos(conexion, equipo.equipo_id);
      continue;
    }

    const nuevoLider = sucesores[0].usuario_id;
    await conexion.query(
      "UPDATE equipo_miembros SET es_lider = 0 WHERE equipo_id = ? AND usuario_id = ?",
      [equipo.equipo_id, usuarioId]
    );
    await conexion.query(
      "UPDATE equipo_miembros SET es_lider = 1 WHERE equipo_id = ? AND usuario_id = ?",
      [equipo.equipo_id, nuevoLider]
    );
    await conexion.query(
      "INSERT INTO notificaciones (usuario_id, mensaje) VALUES (?, ?)",
      [nuevoLider, `Ahora eres el líder del equipo ${equipo.nombre}.`]
    );
  }
}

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

    // En una sola transacción: se traspasan los liderazgos y se desactiva la cuenta.
    const conexion = await pool.getConnection();
    try {
      await conexion.beginTransaction();
      await traspasarLiderazgos(conexion, req.usuario.id);
      await conexion.query("UPDATE usuarios SET activo = 0 WHERE id = ?", [req.usuario.id]);
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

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

async function crearEquipo(req, res) {
  const archivo = req.file ? `/uploads/${req.file.filename}` : null;

  // Cualquier rechazo borra también la imagen que ya se había subido al disco.
  const rechazar = (estado, mensaje) => {
    borrarArchivoSubido(archivo);
    return res.status(estado).json({ ok: false, mensaje });
  };

  try {
    const nombre = typeof req.body.nombre === "string" ? req.body.nombre.trim() : "";

    if (nombre.length < 3 || nombre.length > 50) {
      return rechazar(400, "El nombre del equipo debe tener entre 3 y 50 caracteres.");
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return rechazar(403, "Esta cuenta no está disponible.");
    }
    if (usuario.rol !== "jugador") {
      return rechazar(403, "Solo las cuentas de jugador pueden crear equipos.");
    }

    const [repetidos] = await pool.query("SELECT id FROM equipos WHERE nombre = ?", [nombre]);
    if (repetidos.length > 0) {
      return rechazar(409, "Ese nombre de equipo ya está en uso.");
    }

    // Transacción: se guardan el equipo y su líder, o no se guarda nada.
    const conexion = await pool.getConnection();
    let idEquipo;
    try {
      await conexion.beginTransaction();
      const [resultado] = await conexion.query(
        "INSERT INTO equipos (nombre, logo_url) VALUES (?, ?)",
        [nombre, archivo]
      );
      idEquipo = resultado.insertId;
      await conexion.query(
        "INSERT INTO equipo_miembros (equipo_id, usuario_id, es_lider) VALUES (?, ?, 1)",
        [idEquipo, req.usuario.id]
      );
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    res.status(201).json({
      ok: true,
      equipo: { id: idEquipo, nombre, logo: urlPublica(archivo), banner: null, es_lider: true, miembros: 1 },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return rechazar(409, "Ese nombre de equipo ya está en uso.");
    }
    borrarArchivoSubido(archivo);
    console.error("Error al crear el equipo:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// Los equipos en los que estoy como miembro activo (primero los que lidero).
async function obtenerMisEquipos(req, res) {
  try {
    const [equipos] = await pool.query(
      `SELECT e.id, e.nombre, e.logo_url, e.banner_url, em.es_lider,
              (SELECT COUNT(*) FROM equipo_miembros m JOIN usuarios mu ON mu.id = m.usuario_id
              WHERE m.equipo_id = e.id AND m.activo = 1 AND mu.activo = 1) AS miembros
       FROM equipo_miembros em
       JOIN equipos e ON e.id = em.equipo_id
       WHERE em.usuario_id = ? AND em.activo = 1 AND e.activo = 1
       ORDER BY em.es_lider DESC, em.unido_en DESC`,
      [req.usuario.id]
    );

    res.json({
      ok: true,
      equipos: equipos.map((e) => ({
        id: e.id,
        nombre: e.nombre,
        logo: urlPublica(e.logo_url),
        banner: urlPublica(e.banner_url),
        es_lider: Boolean(e.es_lider),
        miembros: e.miembros,
      })),
    });
  } catch (error) {
    console.error("Error al consultar los equipos:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function obtenerEquipo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de equipo no válido." });
    }

    // 1. El equipo
    const [equipos] = await pool.query(
      `SELECT id, nombre, logo_url, banner_url, DATE_FORMAT(creado_en, '%Y-%m-%d') AS creado_en
       FROM equipos
       WHERE id = ? AND activo = 1`,
      [id]
    );
    if (equipos.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "Ese equipo no existe o ya no está disponible." });
    }
    const equipo = equipos[0];

    // 2. Miembros activos (primero el líder). Solo se publican nombre y foto, nunca el correo.
    const [miembros] = await pool.query(
      `SELECT u.id AS usuario_id, u.nombre_usuario AS nick, u.foto_url, em.es_lider,
              DATE_FORMAT(em.unido_en, '%Y-%m-%d') AS unido_en
       FROM equipo_miembros em
       JOIN usuarios u ON u.id = em.usuario_id
       WHERE em.equipo_id = ? AND em.activo = 1 AND u.activo = 1
       ORDER BY em.es_lider DESC, em.unido_en, u.id`,
      [id]
    );

    // 3. Estadísticas: se calculan con los partidos jugados, no se guardan.
    const [partidos] = await pool.query(
      `SELECT
         COUNT(*) AS jugados,
         COALESCE(SUM(CASE
           WHEN (i.id = p.inscripcion_a AND p.puntaje_a > p.puntaje_b)
             OR (i.id = p.inscripcion_b AND p.puntaje_b > p.puntaje_a) THEN 1 ELSE 0 END), 0) AS ganados,
         COALESCE(SUM(CASE WHEN p.puntaje_a = p.puntaje_b THEN 1 ELSE 0 END), 0) AS empatados,
         COALESCE(SUM(CASE
           WHEN (i.id = p.inscripcion_a AND p.puntaje_a < p.puntaje_b)
             OR (i.id = p.inscripcion_b AND p.puntaje_b < p.puntaje_a) THEN 1 ELSE 0 END), 0) AS perdidos
       FROM inscripciones i
       JOIN partidos p ON p.inscripcion_a = i.id OR p.inscripcion_b = i.id
       WHERE i.equipo_id = ? AND i.activo = 1 AND p.jugado = 1`,
      [id]
    );

    const [torneos] = await pool.query(
      "SELECT COUNT(DISTINCT torneo_id) AS total FROM inscripciones WHERE equipo_id = ? AND activo = 1",
      [id]
    );

    // 4. Quién pregunta: sale del token (si lo hay) y de la lista de miembros activos.
    const yo = req.usuario ? miembros.find((m) => m.usuario_id === req.usuario.id) : null;

    res.json({
      ok: true,
      equipo: {
        id: equipo.id,
        nombre: equipo.nombre,
        logo: urlPublica(equipo.logo_url),
        banner: urlPublica(equipo.banner_url),
        creado_en: equipo.creado_en,
        miembros_total: miembros.length,
      },
      miembros: miembros.map((m) => ({
        usuario_id: m.usuario_id,
        nick: m.nick,
        foto: urlPublica(m.foto_url),
        es_lider: Boolean(m.es_lider),
        unido_en: m.unido_en,
      })),
      yo: {
        es_miembro: Boolean(yo),
        es_lider: Boolean(yo && yo.es_lider),
      },
      estadisticas: {
        torneos: Number(torneos[0].total),
        jugados: Number(partidos[0].jugados),
        ganados: Number(partidos[0].ganados),
        empatados: Number(partidos[0].empatados),
        perdidos: Number(partidos[0].perdidos),
      },
    });
  } catch (error) {
    console.error("Error al consultar el equipo:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function salirDelEquipo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de equipo no válido." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    // Mi membresía activa en este equipo
    const [membresias] = await pool.query(
      `SELECT em.es_lider, e.nombre
       FROM equipo_miembros em
       JOIN equipos e ON e.id = em.equipo_id
       WHERE em.equipo_id = ? AND em.usuario_id = ? AND em.activo = 1 AND e.activo = 1`,
      [id, req.usuario.id]
    );
    if (membresias.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "No perteneces a este equipo." });
    }
    const esLider = Boolean(membresias[0].es_lider);
    const nombreEquipo = membresias[0].nombre;

    let nuevoLider = null;
    let equipoDesactivado = false;

    if (esLider) {
      // Quiénes pueden heredar el liderazgo: miembros activos con la cuenta activa.
      const [candidatos] = await pool.query(
        `SELECT em.usuario_id
         FROM equipo_miembros em
         JOIN usuarios u ON u.id = em.usuario_id
         WHERE em.equipo_id = ? AND em.activo = 1 AND u.activo = 1 AND em.usuario_id <> ?`,
        [id, req.usuario.id]
      );

      if (candidatos.length === 0) {
        equipoDesactivado = true;
      } else {
        nuevoLider = Number((req.body || {}).nuevo_lider_id);
        if (!Number.isInteger(nuevoLider)) {
          return res.status(400).json({ ok: false, mensaje: "Elige quién será el nuevo líder del equipo." });
        }
        if (!candidatos.some((c) => c.usuario_id === nuevoLider)) {
          return res.status(400).json({ ok: false, mensaje: "Ese jugador no es un miembro activo de este equipo." });
        }
      }
    }

    // Transacción: salir, traspasar el liderazgo y avisar, o nada.
    const conexion = await pool.getConnection();
    try {
      await conexion.beginTransaction();

      await conexion.query(
        "UPDATE equipo_miembros SET activo = 0, es_lider = 0 WHERE equipo_id = ? AND usuario_id = ?",
        [id, req.usuario.id]
      );

      if (nuevoLider) {
        await conexion.query(
          "UPDATE equipo_miembros SET es_lider = 1 WHERE equipo_id = ? AND usuario_id = ?",
          [id, nuevoLider]
        );
        await conexion.query(
          "INSERT INTO notificaciones (usuario_id, mensaje) VALUES (?, ?)",
          [nuevoLider, `${usuario.nombre_usuario} salió de ${nombreEquipo} y te eligió como nuevo líder.`]
        );
      }

      if (equipoDesactivado) {
        await conexion.query("UPDATE equipos SET activo = 0 WHERE id = ?", [id]);
        await retirarEquipoDeTorneosActivos(conexion, id);
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    res.json({ ok: true, equipo_desactivado: equipoDesactivado });
  } catch (error) {
    console.error("Error al salir del equipo:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function equipoDelLider(idEquipo, usuarioId) {
  const [filas] = await pool.query(
    `SELECT e.id, e.nombre
     FROM equipos e
     JOIN equipo_miembros em ON em.equipo_id = e.id
     WHERE e.id = ? AND e.activo = 1 AND em.usuario_id = ? AND em.es_lider = 1 AND em.activo = 1`,
    [idEquipo, usuarioId]
  );
  return filas[0] || null;
}

async function buscarJugadores(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de equipo no válido." });
    }

    const texto = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 30) : "";
    if (texto.length < 2) {
      return res.status(400).json({ ok: false, mensaje: "Escribe al menos 2 letras del nombre de usuario." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }
    if (!(await equipoDelLider(id, req.usuario.id))) {
      return res.status(403).json({ ok: false, mensaje: "Solo el líder del equipo puede invitar jugadores." });
    }

    // Se escapan % y _ para que se busquen como letras normales.
    const patron = `%${texto.replace(/[\\%_]/g, "\\$&")}%`;

    const [jugadores] = await pool.query(
      `SELECT u.id AS usuario_id, u.nombre_usuario AS nick, u.foto_url,
              EXISTS (SELECT 1 FROM equipo_invitaciones i
                      WHERE i.equipo_id = ? AND i.invitado_id = u.id AND i.estado = 'pendiente') AS invitado
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE r.nombre = 'jugador' AND u.activo = 1 AND u.nombre_usuario LIKE ?
         AND u.id NOT IN (SELECT usuario_id FROM equipo_miembros WHERE equipo_id = ? AND activo = 1)
       ORDER BY u.nombre_usuario
       LIMIT 8`,
      [id, patron, id]
    );

    res.json({
      ok: true,
      jugadores: jugadores.map((j) => ({
        usuario_id: j.usuario_id,
        nick: j.nick,
        foto: urlPublica(j.foto_url),
        invitado: Boolean(j.invitado),
      })),
    });
  } catch (error) {
    console.error("Error al buscar jugadores:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function invitarJugador(req, res) {
  const MENSAJE_REPETIDA = "Ya enviaste una invitación a ese jugador.";

  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de equipo no válido." });
    }

    const invitadoId = Number((req.body || {}).usuario_id);
    if (!Number.isInteger(invitadoId) || invitadoId < 1) {
      return res.status(400).json({ ok: false, mensaje: "Elige a qué jugador quieres invitar." });
    }

    const lider = await leerCuentaCompleta(req.usuario.id);
    if (!lider || !lider.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }
    const equipo = await equipoDelLider(id, req.usuario.id);
    if (!equipo) {
      return res.status(403).json({ ok: false, mensaje: "Solo el líder del equipo puede invitar jugadores." });
    }

    // El invitado debe ser un jugador con la cuenta activa.
    const [candidatos] = await pool.query(
      `SELECT u.id FROM usuarios u JOIN roles r ON r.id = u.rol_id
       WHERE u.id = ? AND u.activo = 1 AND r.nombre = 'jugador'`,
      [invitadoId]
    );
    if (candidatos.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "Ese jugador no está disponible." });
    }

    const [miembros] = await pool.query(
      "SELECT 1 FROM equipo_miembros WHERE equipo_id = ? AND usuario_id = ? AND activo = 1",
      [id, invitadoId]
    );
    if (miembros.length > 0) {
      return res.status(409).json({ ok: false, mensaje: "Ese jugador ya es miembro del equipo." });
    }

    const [pendientes] = await pool.query(
      "SELECT id FROM equipo_invitaciones WHERE equipo_id = ? AND invitado_id = ? AND estado = 'pendiente'",
      [id, invitadoId]
    );
    if (pendientes.length > 0) {
      return res.status(409).json({ ok: false, mensaje: MENSAJE_REPETIDA });
    }

    // La invitación y el aviso al jugador se guardan juntos, o ninguno.
    const conexion = await pool.getConnection();
    let idInvitacion;
    try {
      await conexion.beginTransaction();
      const [resultado] = await conexion.query(
        "INSERT INTO equipo_invitaciones (equipo_id, invitado_id, invitador_id) VALUES (?, ?, ?)",
        [id, invitadoId, req.usuario.id]
      );
      idInvitacion = resultado.insertId;
      await conexion.query(
        "INSERT INTO notificaciones (usuario_id, mensaje) VALUES (?, ?)",
        [invitadoId, `${lider.nombre_usuario} te invitó al equipo ${equipo.nombre}.`]
      );
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    res.status(201).json({ ok: true, invitacion: { id: idInvitacion, estado: "pendiente" } });
  } catch (error) {
    // Dos invitaciones en el mismo instante: el UNIQUE de la tabla es la última barrera.
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ ok: false, mensaje: MENSAJE_REPETIDA });
    }
    console.error("Error al invitar al jugador:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function obtenerMisInvitaciones(req, res) {
  try {
    const [filas] = await pool.query(
      `SELECT i.id, e.id AS equipo_id, e.nombre AS equipo, e.logo_url,
              u.nombre_usuario AS invitador,
              DATE_FORMAT(i.creada_en, '%Y-%m-%d %H:%i:%s') AS creada_en
       FROM equipo_invitaciones i
       JOIN equipos e ON e.id = i.equipo_id AND e.activo = 1
       JOIN usuarios u ON u.id = i.invitador_id
       WHERE i.invitado_id = ? AND i.estado = 'pendiente'
       ORDER BY i.creada_en DESC, i.id DESC`,
      [req.usuario.id]
    );

    res.json({
      ok: true,
      invitaciones: filas.map((f) => ({
        id: f.id,
        invitador: f.invitador,
        creada_en: f.creada_en,
        equipo: { id: f.equipo_id, nombre: f.equipo, logo: urlPublica(f.logo_url) },
      })),
    });
  } catch (error) {
    console.error("Error al consultar las invitaciones:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function aceptarInvitacion(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de invitación no válido." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    // Solo el invitado puede responder, y solo mientras la invitación siga pendiente.
    const [filas] = await pool.query(
      `SELECT i.equipo_id, i.invitador_id, e.nombre AS equipo, e.activo AS equipo_activo
       FROM equipo_invitaciones i
       JOIN equipos e ON e.id = i.equipo_id
       WHERE i.id = ? AND i.invitado_id = ? AND i.estado = 'pendiente'`,
      [id, req.usuario.id]
    );
    if (filas.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "Esa invitación no existe o ya fue respondida." });
    }
    const invitacion = filas[0];

    // Si el equipo se desactivó mientras tanto, la invitación se cancela.
    if (!invitacion.equipo_activo) {
      await pool.query(
        "UPDATE equipo_invitaciones SET estado = 'cancelada', respondida_en = NOW() WHERE id = ?",
        [id]
      );
      return res.status(409).json({ ok: false, mensaje: "Ese equipo ya no está disponible." });
    }

    let aceptada = false;
    const conexion = await pool.getConnection();
    try {
      await conexion.beginTransaction();

      // Se marca solo si sigue pendiente: evita aceptarla dos veces a la vez.
      const [marca] = await conexion.query(
        "UPDATE equipo_invitaciones SET estado = 'aceptada', respondida_en = NOW() WHERE id = ? AND invitado_id = ? AND estado = 'pendiente'",
        [id, req.usuario.id]
      );
      aceptada = marca.affectedRows === 1;

      if (aceptada) {
        const [miembro] = await conexion.query(
          "SELECT activo FROM equipo_miembros WHERE equipo_id = ? AND usuario_id = ? FOR UPDATE",
          [invitacion.equipo_id, req.usuario.id]
        );

        if (miembro.length === 0) {
          await conexion.query(
            "INSERT INTO equipo_miembros (equipo_id, usuario_id, es_lider) VALUES (?, ?, 0)",
            [invitacion.equipo_id, req.usuario.id]
          );
        } else if (!miembro[0].activo) {
          // Ya estuvo en el equipo y salió: se reactiva su fila, con la fecha de ahora y sin liderazgo.
          await conexion.query(
            "UPDATE equipo_miembros SET activo = 1, es_lider = 0, unido_en = NOW() WHERE equipo_id = ? AND usuario_id = ?",
            [invitacion.equipo_id, req.usuario.id]
          );
        }

        await conexion.query(
          "INSERT INTO notificaciones (usuario_id, mensaje) VALUES (?, ?)",
          [invitacion.invitador_id, `${usuario.nombre_usuario} aceptó tu invitación a ${invitacion.equipo}.`]
        );
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    if (!aceptada) {
      return res.status(409).json({ ok: false, mensaje: "Esa invitación ya fue respondida." });
    }

    res.json({ ok: true, equipo: { id: invitacion.equipo_id, nombre: invitacion.equipo } });
  } catch (error) {
    console.error("Error al aceptar la invitación:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function rechazarInvitacion(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de invitación no válido." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    const [resultado] = await pool.query(
      "UPDATE equipo_invitaciones SET estado = 'rechazada', respondida_en = NOW() WHERE id = ? AND invitado_id = ? AND estado = 'pendiente'",
      [id, req.usuario.id]
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: "Esa invitación no existe o ya fue respondida." });
    }

    res.json({ ok: true });
  } catch (error) {
    console.error("Error al rechazar la invitación:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// configuracion de equipo
// Guardia: solo deja pasar al líder (con la cuenta activa) del equipo de la dirección.
// Va ANTES de recibir archivos, así quien no es líder ni siquiera logra guardar uno en el disco.
async function exigirLiderDelEquipo(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de equipo no válido." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    const equipo = await equipoDelLider(id, req.usuario.id);
    if (!equipo) {
      return res.status(403).json({ ok: false, mensaje: "Solo el líder del equipo puede hacer este cambio." });
    }

    req.equipo = equipo;
    next();
  } catch (error) {
    console.error("Error al comprobar el liderazgo:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// Los datos del equipo que se devuelven después de cada cambio.
async function leerEquipoPublico(id) {
  const [filas] = await pool.query("SELECT id, nombre, logo_url, banner_url FROM equipos WHERE id = ?", [id]);
  const e = filas[0];
  return { id: e.id, nombre: e.nombre, logo: urlPublica(e.logo_url), banner: urlPublica(e.banner_url) };
}

async function actualizarEquipo(req, res) {
  try {
    const nombre = typeof (req.body || {}).nombre === "string" ? req.body.nombre.trim() : "";
    if (nombre.length < 3 || nombre.length > 50) {
      return res.status(400).json({ ok: false, mensaje: "El nombre del equipo debe tener entre 3 y 50 caracteres." });
    }

    const [repetidos] = await pool.query("SELECT id FROM equipos WHERE nombre = ? AND id <> ?", [nombre, req.equipo.id]);
    if (repetidos.length > 0) {
      return res.status(409).json({ ok: false, mensaje: "Ese nombre de equipo ya está en uso." });
    }

    await pool.query("UPDATE equipos SET nombre = ? WHERE id = ?", [nombre, req.equipo.id]);
    res.json({ ok: true, equipo: await leerEquipoPublico(req.equipo.id) });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ ok: false, mensaje: "Ese nombre de equipo ya está en uso." });
    }
    console.error("Error al actualizar el equipo:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// Una sola función sirve para el logo y el banner: solo cambia la columna (la fijamos nosotros, no el usuario).
function crearCambioDeImagenEquipo(columna) {
  return async (req, res) => {
    const archivoNuevo = req.file ? `/uploads/${req.file.filename}` : null;
    try {
      if (!archivoNuevo) {
        return res.status(400).json({ ok: false, mensaje: "Debes enviar una imagen JPG, PNG o WebP." });
      }

      const [filas] = await pool.query(`SELECT ${columna} AS anterior FROM equipos WHERE id = ?`, [req.equipo.id]);
      await pool.query(`UPDATE equipos SET ${columna} = ? WHERE id = ?`, [archivoNuevo, req.equipo.id]);
      borrarArchivoSubido(filas[0].anterior);

      res.json({ ok: true, equipo: await leerEquipoPublico(req.equipo.id) });
    } catch (error) {
      borrarArchivoSubido(archivoNuevo);
      console.error("Error al cambiar la imagen del equipo:", error.message);
      res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
    }
  };
}

function crearQuitarImagenEquipo(columna) {
  return async (req, res) => {
    try {
      const [filas] = await pool.query(`SELECT ${columna} AS anterior FROM equipos WHERE id = ?`, [req.equipo.id]);
      await pool.query(`UPDATE equipos SET ${columna} = NULL WHERE id = ?`, [req.equipo.id]);
      borrarArchivoSubido(filas[0].anterior);

      res.json({ ok: true, equipo: await leerEquipoPublico(req.equipo.id) });
    } catch (error) {
      console.error("Error al quitar la imagen del equipo:", error.message);
      res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
    }
  };
}

const subirLogoEquipo = crearCambioDeImagenEquipo("logo_url");
const subirBannerEquipo = crearCambioDeImagenEquipo("banner_url");
const quitarLogoEquipo = crearQuitarImagenEquipo("logo_url");
const quitarBannerEquipo = crearQuitarImagenEquipo("banner_url");

async function desactivarEquipo(req, res) {
  try {
    // No se puede desactivar mientras esté inscrito en un torneo que aún no termina.
    const [torneos] = await pool.query(
      `SELECT t.nombre
       FROM inscripciones i
       JOIN torneos t ON t.id = i.torneo_id
       WHERE i.equipo_id = ? AND i.activo = 1 AND t.activo = 1 AND t.estado = 'publicado'
         AND (t.fecha_fin IS NULL OR t.fecha_fin >= NOW())
       LIMIT 1`,
      [req.equipo.id]
    );
    if (torneos.length > 0) {
      return res.status(409).json({
        ok: false,
        mensaje: `El equipo está inscrito en el torneo ${torneos[0].nombre}, que aún no termina. Retira la inscripción antes de desactivarlo.`,
      });
    }

    // Se desactiva el equipo y se avisa a los demás miembros, o no se hace nada.
    const conexion = await pool.getConnection();
    try {
      await conexion.beginTransaction();
      await conexion.query("UPDATE equipos SET activo = 0 WHERE id = ?", [req.equipo.id]);
      await conexion.query(
        `INSERT INTO notificaciones (usuario_id, mensaje)
         SELECT usuario_id, ? FROM equipo_miembros WHERE equipo_id = ? AND activo = 1 AND usuario_id <> ?`,
        [`El líder desactivó el equipo ${req.equipo.nombre}.`, req.equipo.id, req.usuario.id]
      );
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    res.json({ ok: true });
  } catch (error) {
    console.error("Error al desactivar el equipo:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function retirarEquipoDeTorneosActivos(conexion, idEquipo) {
  await conexion.query(
    `UPDATE inscripciones SET activo = 0
     WHERE equipo_id = ? AND torneo_id IN (
       SELECT id FROM torneos WHERE estado = 'publicado' AND (fecha_fin IS NULL OR fecha_fin >= NOW())
     )`,
    [idEquipo]
  );
}

async function inscribirse(req, res) {
  try {
    const idTorneo = Number(req.params.id);
    if (!Number.isInteger(idTorneo) || idTorneo < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de torneo no válido." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }
    if (usuario.rol !== "jugador") {
      return res.status(403).json({ ok: false, mensaje: "Solo las cuentas de jugador pueden inscribirse a torneos." });
    }

    const conexion = await pool.getConnection();
    let idInscripcion;
    try {
      await conexion.beginTransaction();

      // Se bloquea la fila del torneo: dos inscripciones a la vez no pueden pasarse del cupo.
      const [torneos] = await conexion.query(
        `SELECT id, nombre, modalidad, max_participantes, COALESCE(jugadores_por_equipo, 1) AS por_equipo,
                (NOW() < inscripcion_inicio) AS antes, (NOW() > inscripcion_fin) AS despues
         FROM torneos
         WHERE id = ? AND activo = 1 AND estado = 'publicado'
         FOR UPDATE`,
        [idTorneo]
      );
      if (torneos.length === 0) throw new ErrorDeNegocio(404, "Ese torneo no existe.");
      const torneo = torneos[0];

      if (torneo.antes) throw new ErrorDeNegocio(409, "Las inscripciones de este torneo todavía no abren.");
      if (torneo.despues) throw new ErrorDeNegocio(409, "Las inscripciones de este torneo ya cerraron.");

      // Quién se inscribe: el jugador (individual) o su equipo (por equipos). La columna la fijamos nosotros.
      const esIndividual = torneo.modalidad === "individual";
      let columna = "usuario_id";
      let valor = req.usuario.id;
      let equipo = null;

      if (!esIndividual) {
        const idEquipo = Number((req.body || {}).equipo_id);
        if (!Number.isInteger(idEquipo) || idEquipo < 1) {
          throw new ErrorDeNegocio(400, "Elige con qué equipo quieres inscribirte.");
        }

        equipo = await equipoDelLider(idEquipo, req.usuario.id);
        if (!equipo) throw new ErrorDeNegocio(403, "Solo el líder del equipo puede inscribirlo en un torneo.");

        const [miembros] = await conexion.query(
          `SELECT COUNT(*) AS total
           FROM equipo_miembros em
           JOIN usuarios u ON u.id = em.usuario_id
           WHERE em.equipo_id = ? AND em.activo = 1 AND u.activo = 1`,
          [idEquipo]
        );
        if (miembros[0].total < torneo.por_equipo) {
          throw new ErrorDeNegocio(
            409,
            `Tu equipo necesita al menos ${torneo.por_equipo} miembros para inscribirse y tiene ${miembros[0].total}.`
          );
        }

        // Un jugador no puede estar en dos equipos inscritos en el mismo torneo.
        const [conflicto] = await conexion.query(
          `SELECT u.nombre_usuario
           FROM equipo_miembros em
           JOIN usuarios u ON u.id = em.usuario_id
           WHERE em.equipo_id = ? AND em.activo = 1
             AND EXISTS (
               SELECT 1
               FROM equipo_miembros otro
               JOIN inscripciones i ON i.equipo_id = otro.equipo_id AND i.torneo_id = ? AND i.activo = 1
               WHERE otro.usuario_id = em.usuario_id AND otro.activo = 1 AND otro.equipo_id <> em.equipo_id
             )
           LIMIT 1`,
          [idEquipo, idTorneo]
        );
        if (conflicto.length > 0) {
          throw new ErrorDeNegocio(409, `${conflicto[0].nombre_usuario} ya participa en este torneo con otro equipo.`);
        }

        columna = "equipo_id";
        valor = idEquipo;
      }

      const [previas] = await conexion.query(
        `SELECT id, activo FROM inscripciones WHERE torneo_id = ? AND ${columna} = ?`,
        [idTorneo, valor]
      );
      if (previas.length > 0 && previas[0].activo) {
        throw new ErrorDeNegocio(409, esIndividual ? "Ya estás inscrito en este torneo." : "Tu equipo ya está inscrito en este torneo.");
      }

      const [cupo] = await conexion.query(
        "SELECT COUNT(*) AS total FROM inscripciones WHERE torneo_id = ? AND activo = 1",
        [idTorneo]
      );
      if (cupo[0].total >= torneo.max_participantes) {
        throw new ErrorDeNegocio(409, "Este torneo ya está lleno.");
      }

      if (previas.length > 0) {
        // Ya estuvo inscrito y se retiró: se reactiva su fila, con la fecha de ahora.
        await conexion.query("UPDATE inscripciones SET activo = 1, inscrito_en = NOW() WHERE id = ?", [previas[0].id]);
        idInscripcion = previas[0].id;
      } else {
        const [resultado] = await conexion.query(
          `INSERT INTO inscripciones (torneo_id, ${columna}) VALUES (?, ?)`,
          [idTorneo, valor]
        );
        idInscripcion = resultado.insertId;
      }

      // Si se inscribió un equipo, el resto de sus miembros recibe un aviso.
      if (equipo) {
        await conexion.query(
          `INSERT INTO notificaciones (usuario_id, mensaje)
           SELECT usuario_id, ? FROM equipo_miembros WHERE equipo_id = ? AND activo = 1 AND usuario_id <> ?`,
          [`El líder inscribió a ${equipo.nombre} en el torneo ${torneo.nombre}.`, equipo.id, req.usuario.id]
        );
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    res.status(201).json({ ok: true, inscripcion: { id: idInscripcion, torneo_id: idTorneo } });
  } catch (error) {
    if (error instanceof ErrorDeNegocio) {
      return res.status(error.estado).json({ ok: false, mensaje: error.message });
    }
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ ok: false, mensaje: "Ya estás inscrito en este torneo." });
    }
    console.error("Error al inscribirse:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function retirarInscripcion(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de inscripción no válido." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    const [filas] = await pool.query(
      `SELECT i.usuario_id, i.equipo_id, t.nombre AS torneo, (NOW() >= t.fecha_inicio) AS iniciado
       FROM inscripciones i
       JOIN torneos t ON t.id = i.torneo_id
       WHERE i.id = ? AND i.activo = 1`,
      [id]
    );
    if (filas.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "Esa inscripción no existe." });
    }
    const inscripcion = filas[0];

    // Solo puede retirarla quien inscribió: el propio jugador o el líder del equipo.
    let equipo = null;
    if (inscripcion.usuario_id) {
      if (inscripcion.usuario_id !== req.usuario.id) {
        return res.status(403).json({ ok: false, mensaje: "Esa inscripción no es tuya." });
      }
    } else {
      equipo = await equipoDelLider(inscripcion.equipo_id, req.usuario.id);
      if (!equipo) {
        return res.status(403).json({ ok: false, mensaje: "Solo el líder del equipo puede retirarlo del torneo." });
      }
    }

    if (inscripcion.iniciado) {
      return res.status(409).json({ ok: false, mensaje: "El torneo ya comenzó: no se puede retirar la inscripción." });
    }

    const conexion = await pool.getConnection();
    try {
      await conexion.beginTransaction();
      await conexion.query("UPDATE inscripciones SET activo = 0 WHERE id = ?", [id]);

      if (equipo) {
        await conexion.query(
          `INSERT INTO notificaciones (usuario_id, mensaje)
           SELECT usuario_id, ? FROM equipo_miembros WHERE equipo_id = ? AND activo = 1 AND usuario_id <> ?`,
          [`El líder retiró a ${equipo.nombre} del torneo ${inscripcion.torneo}.`, equipo.id, req.usuario.id]
        );
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    res.json({ ok: true });
  } catch (error) {
    console.error("Error al retirar la inscripción:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// Mis torneos: aquellos en los que estoy inscrito yo o alguno de mis equipos.
async function obtenerMisInscripciones(req, res) {
  try {
    const COLUMNAS = `
      i.id AS inscripcion_id, t.id AS torneo_id, t.nombre AS torneo, t.modalidad,
      j.nombre AS juego, j.imagen_url AS imagen,
      DATE_FORMAT(t.fecha_inicio, '%Y-%m-%d') AS inicia_en,
      CASE
        WHEN t.estado = 'finalizado' OR (t.fecha_fin IS NOT NULL AND NOW() > t.fecha_fin) THEN 'finalizado'
        WHEN NOW() >= t.fecha_inicio THEN 'en_curso'
        ELSE 'abierto'
      END AS estado`;

    const [filas] = await pool.query(
      `SELECT ${COLUMNAS}, NULL AS equipo, (NOW() < t.fecha_inicio) AS puede_retirar
       FROM inscripciones i
       JOIN torneos t ON t.id = i.torneo_id AND t.activo = 1 AND t.estado IN ('publicado', 'finalizado')
       JOIN juegos j ON j.id = t.juego_id
       WHERE i.activo = 1 AND i.usuario_id = ?
       UNION ALL
       SELECT ${COLUMNAS}, e.nombre AS equipo, (em.es_lider = 1 AND NOW() < t.fecha_inicio) AS puede_retirar
       FROM inscripciones i
       JOIN torneos t ON t.id = i.torneo_id AND t.activo = 1 AND t.estado IN ('publicado', 'finalizado')
       JOIN juegos j ON j.id = t.juego_id
       JOIN equipos e ON e.id = i.equipo_id AND e.activo = 1
       JOIN equipo_miembros em ON em.equipo_id = e.id AND em.usuario_id = ? AND em.activo = 1
       WHERE i.activo = 1
       ORDER BY inicia_en`,
      [req.usuario.id, req.usuario.id]
    );

    res.json({
      ok: true,
      inscripciones: filas.map((f) => ({
        inscripcion_id: f.inscripcion_id,
        equipo: f.equipo,
        puede_retirar: Boolean(f.puede_retirar),
        torneo: {
          id: f.torneo_id,
          nombre: f.torneo,
          modalidad: f.modalidad,
          juego: f.juego,
          imagen: f.imagen,
          inicia_en: f.inicia_en,
          estado: f.estado,
        },
      })),
    });
  } catch (error) {
    console.error("Error al consultar las inscripciones:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

// detalle toreno
async function obtenerTorneo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de torneo no válido." });
    }

    // 1. Información general
    const [filas] = await pool.query(
      `SELECT
         t.id, t.nombre, t.descripcion, t.modalidad,
         COALESCE(t.jugadores_por_equipo, 1) AS tamano_equipo,
         t.max_participantes AS cupo, t.organizador_id, t.indicaciones, t.sala_indicaciones,
         DATE_FORMAT(t.indicaciones_actualizadas_en, '%Y-%m-%d %H:%i:%s') AS indicaciones_actualizadas_en,
         u.nombre_usuario AS organizador,
         j.id AS juego_id, j.nombre AS juego, j.categoria, j.imagen_url AS imagen,
         DATE_FORMAT(t.inscripcion_inicio, '%Y-%m-%d %H:%i:%s') AS inscripcion_inicio,
         DATE_FORMAT(t.inscripcion_fin, '%Y-%m-%d %H:%i:%s') AS inscripcion_fin,
         DATE_FORMAT(t.fecha_inicio, '%Y-%m-%d %H:%i:%s') AS fecha_inicio,
         DATE_FORMAT(t.fecha_fin, '%Y-%m-%d %H:%i:%s') AS fecha_fin,
         (NOW() >= t.fecha_inicio) AS iniciado,
         CASE
           WHEN NOW() < t.inscripcion_inicio THEN 'proxima'
           WHEN NOW() > t.inscripcion_fin THEN 'cerrada'
           ELSE 'abierta'
         END AS inscripcion_fase,
         CASE
           WHEN t.estado = 'finalizado' OR (t.fecha_fin IS NOT NULL AND NOW() > t.fecha_fin) THEN 'finalizado'
           WHEN NOW() >= t.fecha_inicio THEN 'en_curso'
           ELSE 'abierto'
         END AS estado
       FROM torneos t
       JOIN juegos j ON j.id = t.juego_id
       JOIN usuarios u ON u.id = t.organizador_id
       WHERE t.id = ? AND t.activo = 1 AND t.estado IN ('publicado', 'finalizado')`,
      [id]
    );
    if (filas.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "Ese torneo no existe." });
    }
    const t = filas[0];

    // 2. Participantes inscritos (equipos o jugadores, según la modalidad)
    const [participantes] = await pool.query(
      `SELECT i.id AS inscripcion_id,
              COALESCE(e.nombre, u.nombre_usuario) AS nombre,
              COALESCE(e.logo_url, u.foto_url) AS imagen
       FROM inscripciones i
       LEFT JOIN equipos e ON e.id = i.equipo_id
       LEFT JOIN usuarios u ON u.id = i.usuario_id
       WHERE i.torneo_id = ? AND i.activo = 1
       ORDER BY i.inscrito_en, i.id`,
      [id]
    );

    // 3. Calendario de partidos
    const [partidos] = await pool.query(
      `SELECT p.id, p.ronda, p.jugado, p.puntaje_a, p.puntaje_b,
              p.inscripcion_a, p.inscripcion_b,
              DATE_FORMAT(p.fecha_hora, '%Y-%m-%d %H:%i:%s') AS fecha_hora,
              COALESCE(ea.nombre, ua.nombre_usuario) AS nombre_a,
              COALESCE(eb.nombre, ub.nombre_usuario) AS nombre_b
       FROM partidos p
       JOIN inscripciones ia ON ia.id = p.inscripcion_a
       LEFT JOIN equipos ea ON ea.id = ia.equipo_id
       LEFT JOIN usuarios ua ON ua.id = ia.usuario_id
       JOIN inscripciones ib ON ib.id = p.inscripcion_b
       LEFT JOIN equipos eb ON eb.id = ib.equipo_id
       LEFT JOIN usuarios ub ON ub.id = ib.usuario_id
       WHERE p.torneo_id = ?
       ORDER BY p.fecha_hora, p.id`,
      [id]
    );

    // 4. Tabla de posiciones: se calcula con los partidos jugados (victoria 3, empate 1)
    const tabla = new Map(
      participantes.map((p) => [
        p.inscripcion_id,
        { inscripcion_id: p.inscripcion_id, nombre: p.nombre, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 },
      ])
    );

    for (const partido of partidos) {
      if (!partido.jugado) continue;
      const a = tabla.get(partido.inscripcion_a);
      const b = tabla.get(partido.inscripcion_b);
      if (!a || !b) continue; // alguno se retiró del torneo

      a.pj++;
      b.pj++;
      a.gf += partido.puntaje_a;
      a.gc += partido.puntaje_b;
      b.gf += partido.puntaje_b;
      b.gc += partido.puntaje_a;

      if (partido.puntaje_a > partido.puntaje_b) {
        a.g++; a.pts += 3; b.p++;
      } else if (partido.puntaje_a < partido.puntaje_b) {
        b.g++; b.pts += 3; a.p++;
      } else {
        a.e++; b.e++; a.pts++; b.pts++;
      }
    }

    // Orden: puntos, diferencia, puntos a favor y nombre.
    const posiciones = [...tabla.values()].sort(
      (x, y) =>
        y.pts - x.pts ||
        (y.gf - y.gc) - (x.gf - x.gc) ||
        y.gf - x.gf ||
        x.nombre.localeCompare(y.nombre, "es")
    );

    // 5. Quién pregunta y qué puede hacer (sale del token, si lo hay)
    let cuenta = null;
    if (req.usuario) {
      const c = await leerCuentaCompleta(req.usuario.id);
      if (c && c.activo) cuenta = c;
    }

    const yo = {
      sesion: Boolean(cuenta),
      es_jugador: Boolean(cuenta && cuenta.rol === "jugador"),
      es_organizador: Boolean(cuenta && t.organizador_id === req.usuario.id),
      participa: false,
      inscripcion: null,
      equipos_elegibles: [],
    };

    if (cuenta) {
      if (t.modalidad === "individual") {
        const [mias] = await pool.query(
          "SELECT id FROM inscripciones WHERE torneo_id = ? AND usuario_id = ? AND activo = 1",
          [id, req.usuario.id]
        );
        if (mias.length > 0) {
          yo.inscripcion = { id: mias[0].id, equipo: null, puede_retirar: !t.iniciado };
        }
      } else {
        // La inscripción de un equipo mío (solo puede haber una por torneo).
        const [mias] = await pool.query(
          `SELECT i.id, e.nombre, em.es_lider
           FROM inscripciones i
           JOIN equipos e ON e.id = i.equipo_id
           JOIN equipo_miembros em ON em.equipo_id = e.id AND em.usuario_id = ? AND em.activo = 1
           WHERE i.torneo_id = ? AND i.activo = 1
           LIMIT 1`,
          [req.usuario.id, id]
        );
        if (mias.length > 0) {
          yo.inscripcion = {
            id: mias[0].id,
            equipo: mias[0].nombre,
            puede_retirar: Boolean(mias[0].es_lider) && !t.iniciado,
          };
        }

        // Los equipos que lidero: de entre ellos elegiré cuál inscribir.
        if (yo.es_jugador) {
          const [equipos] = await pool.query(
            `SELECT e.id, e.nombre, e.logo_url,
                    (SELECT COUNT(*) FROM equipo_miembros m JOIN usuarios mu ON mu.id = m.usuario_id
                     WHERE m.equipo_id = e.id AND m.activo = 1 AND mu.activo = 1) AS miembros,
                    EXISTS (SELECT 1 FROM inscripciones i
                            WHERE i.torneo_id = ? AND i.equipo_id = e.id AND i.activo = 1) AS inscrito
             FROM equipo_miembros em
             JOIN equipos e ON e.id = em.equipo_id AND e.activo = 1
             WHERE em.usuario_id = ? AND em.es_lider = 1 AND em.activo = 1
             ORDER BY e.nombre`,
            [id, req.usuario.id]
          );
          yo.equipos_elegibles = equipos.map((e) => ({
            id: e.id,
            nombre: e.nombre,
            logo: urlPublica(e.logo_url),
            miembros: e.miembros,
            cumple_tamano: e.miembros >= t.tamano_equipo,
            inscrito: Boolean(e.inscrito),
          }));
        }
      }
    }
    yo.participa = yo.inscripcion !== null;

    // Las indicaciones solo las ven los participantes, el organizador y un admin.
    const veIndicaciones = yo.participa || yo.es_organizador || Boolean(cuenta && cuenta.rol === "admin");
    yo.ve_indicaciones = veIndicaciones;
    const hayIndicaciones = Boolean(t.sala_indicaciones || t.indicaciones);

    res.json({
      ok: true,
      torneo: {
        id: t.id,
        nombre: t.nombre,
        descripcion: t.descripcion,
        modalidad: t.modalidad,
        tamano_equipo: t.tamano_equipo,
        cupo: t.cupo,
        inscritos: participantes.length,
        lleno: participantes.length >= t.cupo,
        organizador: t.organizador,
        juego_id: t.juego_id,
        juego: t.juego,
        categoria: t.categoria,
        imagen: t.imagen,
        inscripcion_inicio: t.inscripcion_inicio,
        inscripcion_fin: t.inscripcion_fin,
        fecha_inicio: t.fecha_inicio,
        fecha_fin: t.fecha_fin,
        inscripcion_fase: t.inscripcion_fase,
        estado: t.estado,
        indicaciones:
          veIndicaciones && hayIndicaciones
            ? { sala: t.sala_indicaciones, texto: t.indicaciones, actualizado_en: t.indicaciones_actualizadas_en }
            : null,
      },
      participantes: participantes.map((p) => ({
        inscripcion_id: p.inscripcion_id,
        nombre: p.nombre,
        imagen: urlPublica(p.imagen),
      })),
      partidos,
      posiciones,
      yo,
    });
  } catch (error) {
    console.error("Error al consultar el torneo:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

async function publicarIndicaciones(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ ok: false, mensaje: "Id de torneo no válido." });
    }

    const cuerpo = req.body || {};
    const sala = typeof cuerpo.sala === "string" ? cuerpo.sala.trim() : "";
    const texto = typeof cuerpo.texto === "string" ? cuerpo.texto.trim() : "";

    if (!sala && !texto) {
      return res.status(400).json({ ok: false, mensaje: "Escribe el código de sala o alguna indicación." });
    }
    if (sala.length > 40) {
      return res.status(400).json({ ok: false, mensaje: "El código de sala no puede pasar de 40 caracteres." });
    }
    if (texto.length > 1000) {
      return res.status(400).json({ ok: false, mensaje: "Las indicaciones no pueden pasar de 1000 caracteres." });
    }

    const usuario = await leerCuentaCompleta(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(403).json({ ok: false, mensaje: "Esta cuenta no está disponible." });
    }

    // Solo el organizador que creó el torneo.
    const [torneos] = await pool.query(
      "SELECT id FROM torneos WHERE id = ? AND organizador_id = ? AND activo = 1 AND estado IN ('publicado', 'finalizado')",
      [id, req.usuario.id]
    );
    if (torneos.length === 0) {
      return res.status(403).json({ ok: false, mensaje: "Solo el organizador del torneo puede publicar indicaciones." });
    }

    await pool.query(
      "UPDATE torneos SET sala_indicaciones = ?, indicaciones = ?, indicaciones_actualizadas_en = NOW() WHERE id = ?",
      [sala || null, texto || null, id]
    );

    res.json({ ok: true });
  } catch (error) {
    console.error("Error al publicar las indicaciones:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error en el servidor." });
  }
}

module.exports = { 
  obtenerRoles, registrarUsuario, iniciarSesion, obtenerMiCuenta, obtenerJuegos, 
  obtenerTorneos, actualizarMiCuenta, cambiarMiContrasena, subirFoto, quitarFoto,
  subirBanner, quitarBanner, desactivarMiCuenta,crearSolicitudOrganizador, obtenerMiSolicitud,
  crearEquipo, obtenerMisEquipos, obtenerEquipo, salirDelEquipo, equipoDelLider, buscarJugadores,
  invitarJugador, obtenerMisInvitaciones, aceptarInvitacion, rechazarInvitacion, exigirLiderDelEquipo,
  actualizarEquipo, subirLogoEquipo, subirBannerEquipo, quitarLogoEquipo, quitarBannerEquipo, desactivarEquipo,
  retirarEquipoDeTorneosActivos, inscribirse, retirarInscripcion, obtenerMisInscripciones, obtenerTorneo,
  publicarIndicaciones
};