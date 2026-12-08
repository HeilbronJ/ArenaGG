const jwt = require("jsonwebtoken");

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

module.exports = { verificarToken };