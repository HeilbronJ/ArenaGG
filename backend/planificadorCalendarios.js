// ArenaGG - planificadorCalendarios.js
// Comprueba periódicamente si ya hay torneos listos para generar su calendario.
const { generarCalendariosPendientes } = require("./calendario");

function iniciarPlanificadorCalendarios() {
  let ejecutando = false;

  const revisar = async () => {
    if (ejecutando) return;
    ejecutando = true;
    try {
      await generarCalendariosPendientes();
    } catch (error) {
      console.error("Error al revisar calendarios pendientes:", error.message);
    } finally {
      ejecutando = false;
    }
  };

  // Primera revisión al iniciar el servidor y después una vez por minuto.
  revisar();
  const temporizador = setInterval(revisar, 60 * 1000);
  if (typeof temporizador.unref === "function") temporizador.unref();
  return temporizador;
}

module.exports = { iniciarPlanificadorCalendarios };
