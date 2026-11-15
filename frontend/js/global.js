// ArenaGG - sesion.js
// Sesión simulada guardada en el navegador (localStorage).
// Cuando exista el backend, el login devolverá estos mismos datos (nick y rol).

const nombresRol = {
  jugador: "Jugador",
  organizador: "Organizador",
  admin: "Administrador",
};

function obtenerUsuario() {
  try {
    const usuario = JSON.parse(localStorage.getItem("usuario"));
    return usuario && usuario.nick ? usuario : null;
  } catch {
    return null;
  }
}

function guardarUsuario(usuario) {
  try {
    localStorage.setItem("usuario", JSON.stringify(usuario));
  } catch {
    // Sin almacenamiento disponible: la sesión no se guarda.
  }
}

function cerrarSesion() {
  try {
    localStorage.removeItem("usuario");
  } catch {
    // Sin almacenamiento disponible.
  }
  actualizarEncabezado();
  document.dispatchEvent(new Event("sesion-cambiada"));
}

// Muestra los botones de visitante o el perfil del usuario según haya sesión.
function actualizarEncabezado() {
  const usuario = obtenerUsuario();

  document.querySelectorAll("[data-solo-visitante]").forEach((elemento) => {
    elemento.hidden = Boolean(usuario);
  });
  document.querySelectorAll("[data-solo-sesion]").forEach((elemento) => {
    elemento.hidden = !usuario;
  });

  if (!usuario) return;

  document.querySelector(".usuario-avatar").textContent = usuario.nick.charAt(0).toUpperCase();
  document.querySelector(".usuario-nombre").textContent = usuario.nick;
  document.querySelector(".usuario-rol").textContent = nombresRol[usuario.rol] ?? usuario.rol;
}

document.addEventListener("DOMContentLoaded", () => {
  actualizarEncabezado();

  document.querySelectorAll("[data-cerrar-sesion]").forEach((boton) => {
    boton.addEventListener("click", cerrarSesion);
  });
});