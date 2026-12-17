const multer = require("multer");
const path = require("path");
const fs = require("fs");

const CARPETA_SUBIDAS = path.join(__dirname, "uploads");
fs.mkdirSync(CARPETA_SUBIDAS, { recursive: true });

// La extensión sale del tipo de archivo, nunca del nombre que mande el usuario.
const EXTENSIONES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const subida = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, CARPETA_SUBIDAS),
    filename: (req, file, cb) => cb(null, `${req.usuario.id}-${Date.now()}${EXTENSIONES[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(EXTENSIONES[file.mimetype])),
});

// Recibe un archivo en el campo "imagen". Si algo falla, responde en JSON.
function recibirImagen(req, res, next) {
  subida.single("imagen")(req, res, (error) => {
    if (error) {
      const mensaje =
        error.code === "LIMIT_FILE_SIZE" ? "La imagen no puede pesar más de 2 MB." : "No se pudo recibir la imagen.";
      return res.status(400).json({ ok: false, mensaje });
    }
    next();
  });
}

module.exports = { recibirImagen, CARPETA_SUBIDAS };