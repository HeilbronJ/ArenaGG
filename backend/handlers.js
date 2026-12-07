const pool = require("./database/conexion");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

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
        foto: usuario.foto_url,
        banner: usuario.banner_url,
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
        foto: usuario.foto_url,
        banner: usuario.banner_url,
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

module.exports = { obtenerRoles, registrarUsuario, iniciarSesion, obtenerMiCuenta, obtenerJuegos, obtenerTorneos };