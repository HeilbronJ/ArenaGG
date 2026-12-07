require("dotenv").config();
const express = require("express");
const cors = require("cors");
const handlers = require("./handlers");
const { verificarToken } = require("./auth");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/roles", handlers.obtenerRoles);
app.post("/api/registro", handlers.registrarUsuario);
app.post("/api/login", handlers.iniciarSesion);
app.get("/api/yo", verificarToken, handlers.obtenerMiCuenta);
app.get("/api/juegos", handlers.obtenerJuegos);
app.get("/api/torneos", handlers.obtenerTorneos);

const PUERTO = process.env.PORT || 3000;
app.listen(PUERTO, () => {
  console.log(`Servidor ArenaGG escuchando en http://localhost:${PUERTO}`);
});