// ArenaGG - invitaciones.js
// Pestaña Notificaciones del perfil: invitaciones a equipos pendientes, con aceptar y rechazar.
// Pide los datos a GET /api/yo/invitaciones y responde con POST /api/invitaciones/:id/aceptar o /rechazar.

document.addEventListener("DOMContentLoaded", () => {
  const lista = document.querySelector("#lista-invitaciones");
  const plantilla = document.querySelector("#plantilla-invitacion");
  const vacio = document.querySelector("#invitaciones-vacio");
  const mensaje = document.querySelector("#mensaje-invitaciones");

  // Esta página puede no tener la bandeja.
  if (!lista || !plantilla) return;

  function mostrarMensaje(texto, esError) {
    mensaje.textContent = texto;
    mensaje.classList.toggle("mensaje-error", esError);
    mensaje.classList.toggle("mensaje-exito", !esError);
    mensaje.hidden = false;
  }

  function hayInvitaciones() {
    return lista.querySelector("li") !== null;
  }

  function limpiarLista() {
    lista.querySelectorAll("li").forEach((fila) => fila.remove());
  }

  async function responder(invitacion, fila, accion) {
    const botones = fila.querySelectorAll("button");
    botones.forEach((boton) => {
      boton.disabled = true;
    });
    mensaje.hidden = true;

    const resultado = await llamarApi(`/invitaciones/${invitacion.id}/${accion}`, { metodo: "POST" });

    if (!resultado.ok) {
      botones.forEach((boton) => {
        boton.disabled = false;
      });
      mostrarMensaje(resultado.mensaje, true);
      return;
    }

    fila.remove();
    vacio.hidden = hayInvitaciones();

    if (accion === "aceptar") {
      mostrarMensaje(`Ahora eres parte del equipo ${invitacion.equipo.nombre}.`, false);
      // Avisa a la pestaña Mis equipos para que muestre el equipo nuevo.
      document.dispatchEvent(new Event("equipos-cambiados"));
    } else {
      mostrarMensaje("Invitación rechazada.", false);
    }
  }

  function crearFila(invitacion) {
    const fila = plantilla.content.firstElementChild.cloneNode(true);

    pintarAvatar(fila.querySelector(".miembro-avatar"), {
      nick: invitacion.equipo.nombre,
      foto: invitacion.equipo.logo || "",
    });

    const nombre = fila.querySelector(".miembro-nombre");
    nombre.textContent = invitacion.equipo.nombre;
    nombre.title = invitacion.equipo.nombre;

    fila.querySelector(".miembro-rango").textContent = `Te invitó ${invitacion.invitador}`;

    fila.querySelector('[data-accion="aceptar"]').addEventListener("click", () => {
      responder(invitacion, fila, "aceptar");
    });
    fila.querySelector('[data-accion="rechazar"]').addEventListener("click", () => {
      responder(invitacion, fila, "rechazar");
    });

    return fila;
  }

  async function cargarInvitaciones() {
    if (!obtenerToken()) return;

    const resultado = await llamarApi("/yo/invitaciones");
    if (!resultado.ok) {
      mostrarMensaje(resultado.mensaje || "No se pudieron cargar tus invitaciones.", true);
      return;
    }

    limpiarLista();
    resultado.invitaciones.forEach((invitacion) => lista.append(crearFila(invitacion)));
    vacio.hidden = hayInvitaciones();
  }

  // Se actualiza al abrir la página y cada vez que se entra a la pestaña Notificaciones.
  const pestana = document.querySelector('[data-pestana="notificaciones"]');
  if (pestana) pestana.addEventListener("click", cargarInvitaciones);

  cargarInvitaciones();
});