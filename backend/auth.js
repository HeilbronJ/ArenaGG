const jwt = require("jsonwebtoken");
const pool = require("./database/conexion");

// Revisa que la petición traiga un token válido: Authorization: Bearer <token>
function verificarToken(req, res, next) {
  const cabecera = req.headers.authorization || "";
  const [tipo, token] = cabecera.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ ok: false, mensaje: "Debes iniciar sesión." });
  }

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET); // { id, iat, exp }
    next();
  } catch {
    return res.status(401).json({ ok: false, mensaje: "Tu sesión no es válida o expiró." });
  }
}

// Como verificarToken, pero sin rechazar: si no hay token o no sirve, la petición sigue como visitante.
function tokenOpcional(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");

  if (tipo === "Bearer" && token) {
    try {
      req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      // Token inválido o vencido: se trata como visitante.
    }
  }
  next();
}

// Comprueba el rol directamente en la BD; no confía en datos enviados por el navegador.
async function verificarAdmin(req, res, next) {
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
      return res.status(403).json({ ok: false, mensaje: "La cuenta no está disponible." });
    }
    if (filas[0].rol !== "admin") {
      return res.status(403).json({ ok: false, mensaje: "No tienes permisos para acceder al panel administrativo." });
    }
    next();
  } catch (error) {
    console.error("Error al verificar permisos administrativos:", error.message);
    res.status(500).json({ ok: false, mensaje: "No se pudieron verificar los permisos." });
  }
}

module.exports = { verificarToken, tokenOpcional, verificarAdmin };