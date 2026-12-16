require("dotenv").config();
const express = require("express");
const cors = require("cors");
const handlers = require("./handlers");
const { verificarToken, tokenOpcional, verificarAdmin } = require("./auth");
const adminHandlers = require("./adminHandlers");
const { recibirImagen, CARPETA_SUBIDAS } = require("./subidas");

const app = express();

app.use(cors());
app.use(express.json());
const path = require("path");
app.use(express.static(path.join(__dirname, "..")));

//rutas accesibles para todos
app.get("/api/roles", handlers.obtenerRoles);
app.post("/api/registro", handlers.registrarUsuario);
app.post("/api/login", handlers.iniciarSesion);
app.get("/api/juegos", handlers.obtenerJuegos);
app.get("/api/torneos", handlers.obtenerTorneos);
app.use("/uploads", express.static(CARPETA_SUBIDAS));

//rutas protegidas
app.get("/api/yo", verificarToken, handlers.obtenerMiCuenta);
app.put("/api/yo", verificarToken, handlers.actualizarMiCuenta);
app.put("/api/yo/contrasena", verificarToken, handlers.cambiarMiContrasena);
app.put("/api/yo/foto", verificarToken, recibirImagen, handlers.subirFoto);
app.put("/api/yo/banner", verificarToken, recibirImagen, handlers.subirBanner);
app.delete("/api/yo/foto", verificarToken, handlers.quitarFoto);
app.delete("/api/yo/banner", verificarToken, handlers.quitarBanner);
app.delete("/api/yo", verificarToken, handlers.desactivarMiCuenta);
app.post("/api/yo/solicitud-organizador", verificarToken, handlers.crearSolicitudOrganizador);
app.get("/api/yo/solicitud-organizador", verificarToken, handlers.obtenerMiSolicitud);
app.post("/api/equipos", verificarToken, recibirImagen, handlers.crearEquipo);
app.get("/api/yo/equipos", verificarToken, handlers.obtenerMisEquipos);
app.post("/api/equipos/:id/salir", verificarToken, handlers.salirDelEquipo);

//rutas exclusivas del administrador (el rol se valida contra la BD)
app.get("/api/admin/resumen", verificarToken, verificarAdmin, adminHandlers.obtenerResumen);
app.get("/api/admin/estadisticas", verificarToken, verificarAdmin, adminHandlers.obtenerEstadisticas);
app.get("/api/admin/usuarios", verificarToken, verificarAdmin, adminHandlers.obtenerUsuarios);
app.patch("/api/admin/usuarios/:id", verificarToken, verificarAdmin, adminHandlers.actualizarUsuario);
app.get("/api/admin/torneos", verificarToken, verificarAdmin, adminHandlers.obtenerTorneosAdmin);
app.patch("/api/admin/torneos/:id", verificarToken, verificarAdmin, adminHandlers.actualizarTorneo);
app.get("/api/admin/equipos", verificarToken, verificarAdmin, adminHandlers.obtenerEquiposAdmin);
app.patch("/api/admin/equipos/:id", verificarToken, verificarAdmin, adminHandlers.actualizarEquipo);
app.get("/api/admin/solicitudes", verificarToken, verificarAdmin, adminHandlers.obtenerSolicitudes);
app.patch("/api/admin/solicitudes/:id", verificarToken, verificarAdmin, adminHandlers.resolverSolicitud);

//rutas que verifican el token pero no rechazan la peticion si este esta vencido o alterado
app.get("/api/equipos/:id", tokenOpcional, handlers.obtenerEquipo);

const PUERTO = process.env.PORT || 3000;
app.listen(PUERTO, () => {
  console.log(`Servidor ArenaGG escuchando en http://localhost:${PUERTO}`);
});