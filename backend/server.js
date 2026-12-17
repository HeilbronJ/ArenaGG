require("dotenv").config();
const express = require("express");
const cors = require("cors");
const handlers = require("./handlers");
const { verificarToken, tokenOpcional, verificarAdmin } = require("./auth");
const soloLider = [verificarToken, handlers.exigirLiderDelEquipo];
const { recibirImagen, CARPETA_SUBIDAS } = require("./subidas");
const organizador = require("./organizadorHandlers");
const administrador = require("./adminHandlers");
const { iniciarPlanificadorCalendarios } = require("./planificadorCalendarios");
const soloOrganizador = [verificarToken, organizador.exigirOrganizador];
const soloAdmin = [verificarToken, administrador.exigirAdmin];

const app = express();

app.use(cors());
app.use(express.json());

//rutas accesibles para todos
app.get("/api/roles", handlers.obtenerRoles);
app.post("/api/registro", handlers.registrarUsuario);
app.post("/api/login", handlers.iniciarSesion);
app.get("/api/juegos", handlers.obtenerJuegos);
app.get("/api/torneos", handlers.obtenerTorneos);
app.use("/uploads", express.static(CARPETA_SUBIDAS));

//rutas protegidas de configuracio perfil
app.get("/api/yo", verificarToken, handlers.obtenerMiCuenta);
app.put("/api/yo", verificarToken, handlers.actualizarMiCuenta);
app.put("/api/yo/contrasena", verificarToken, handlers.cambiarMiContrasena);
app.put("/api/yo/foto", verificarToken, recibirImagen, handlers.subirFoto);
app.put("/api/yo/banner", verificarToken, recibirImagen, handlers.subirBanner);
app.delete("/api/yo/foto", verificarToken, handlers.quitarFoto);
app.delete("/api/yo/banner", verificarToken, handlers.quitarBanner);
app.delete("/api/yo", verificarToken, handlers.desactivarMiCuenta);

// rutas protegidas solicitud organizador 
app.post("/api/yo/solicitud-organizador", verificarToken, handlers.crearSolicitudOrganizador);
app.get("/api/yo/solicitud-organizador", verificarToken, handlers.obtenerMiSolicitud);

//rutas potegidas relacionadas a la admiistracion de mis equipos
app.post("/api/equipos", verificarToken, recibirImagen, handlers.crearEquipo);
app.get("/api/yo/equipos", verificarToken, handlers.obtenerMisEquipos);
app.post("/api/equipos/:id/salir", verificarToken, handlers.salirDelEquipo);
app.get("/api/equipos/:id/buscar-jugadores", verificarToken, handlers.buscarJugadores);
app.post("/api/equipos/:id/invitaciones", verificarToken, handlers.invitarJugador);
app.get("/api/yo/invitaciones", verificarToken, handlers.obtenerMisInvitaciones);

// rutas protegidarelacionadas a aceptar o rechazar uan invitacion de equipo
app.post("/api/invitaciones/:id/aceptar", verificarToken, handlers.aceptarInvitacion);
app.post("/api/invitaciones/:id/rechazar", verificarToken, handlers.rechazarInvitacion);

//rutas de configuracion equipo (solo lider)
app.put("/api/equipos/:id", ...soloLider, handlers.actualizarEquipo);
app.put("/api/equipos/:id/logo", ...soloLider, recibirImagen, handlers.subirLogoEquipo);
app.put("/api/equipos/:id/banner", ...soloLider, recibirImagen, handlers.subirBannerEquipo);
app.delete("/api/equipos/:id/logo", ...soloLider, handlers.quitarLogoEquipo);
app.delete("/api/equipos/:id/banner", ...soloLider, handlers.quitarBannerEquipo);
app.delete("/api/equipos/:id", ...soloLider, handlers.desactivarEquipo);

//retas protegidas de detalle_torneo e inscripciones
app.post("/api/torneos/:id/inscripciones", verificarToken, handlers.inscribirse);
app.delete("/api/inscripciones/:id", verificarToken, handlers.retirarInscripcion);
app.get("/api/yo/inscripciones", verificarToken, handlers.obtenerMisInscripciones);

//rutas que verifican el toke pero no rechazan la peticion si este esta vencido o alterado
app.get("/api/equipos/:id", tokenOpcional, handlers.obtenerEquipo);
app.get("/api/torneos/:id", tokenOpcional, handlers.obtenerTorneo);

// rutas protegidas que se enncargan de las indicaciones del organizador en los torneos
app.put("/api/torneos/:id/indicaciones", verificarToken, handlers.publicarIndicaciones);

// rutas protegidas encargadas de dar funcionalidad al panel dse organizador
app.get("/api/organizador/resumen", ...soloOrganizador, organizador.obtenerResumen);
app.get("/api/organizador/torneos", ...soloOrganizador, organizador.listarTorneos);
app.post("/api/organizador/torneos", ...soloOrganizador, organizador.crearTorneo);
app.put("/api/organizador/torneos/:id", ...soloOrganizador, organizador.actualizarTorneo);
app.post("/api/organizador/torneos/:id/publicar", ...soloOrganizador, organizador.publicarTorneo);
app.post("/api/organizador/torneos/:id/cancelar", ...soloOrganizador, organizador.cancelarTorneo);
app.put("/api/organizador/torneos/:id/partidos/:partidoId/resultado", ...soloOrganizador, organizador.guardarResultado);

//rutas exclusivas del administrador (el rol se valida contra la BD)
app.get("/api/admin/resumen", ...soloAdmin, administrador.obtenerResumen);
app.get("/api/admin/estadisticas", ...soloAdmin, administrador.obtenerEstadisticas);
app.get("/api/admin/usuarios", ...soloAdmin, administrador.obtenerUsuarios);
app.patch("/api/admin/usuarios/:id", ...soloAdmin, administrador.actualizarUsuario);
app.get("/api/admin/torneos", ...soloAdmin, administrador.obtenerTorneosAdmin);
app.patch("/api/admin/torneos/:id", ...soloAdmin, administrador.actualizarTorneo);
app.get("/api/admin/equipos", ...soloAdmin, administrador.obtenerEquiposAdmin);
app.patch("/api/admin/equipos/:id", ...soloAdmin, administrador.actualizarEquipo);
app.get("/api/admin/solicitudes", ...soloAdmin, administrador.obtenerSolicitudes);
app.patch("/api/admin/solicitudes/:id", ...soloAdmin, administrador.resolverSolicitud);

const PUERTO = process.env.PORT || 3000;
iniciarPlanificadorCalendarios();

app.listen(PUERTO, () => {
  console.log(`Servidor ArenaGG escuchando en http://localhost:${PUERTO}`);
});