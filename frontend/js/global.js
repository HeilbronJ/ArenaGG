// Login y registro "funcionales" para pruebas: usan las cuentas guardadas en el navegador.
// Cuando exista el backend, aquí se enviarán los datos al servidor.
// Busca el párrafo de error del formulario. Si el HTML no lo tiene, lo crea.
function obtenerMensajeError(formulario) {
  let mensaje = formulario.querySelector(".formulario-error");

  if (!mensaje) {
    mensaje = document.createElement("p");
    mensaje.className = "formulario-error";
    mensaje.setAttribute("role", "alert");
    mensaje.hidden = true;
    formulario.querySelector(".modal-enviar").before(mensaje);
  }

  return mensaje;
}

function mostrarError(formulario, texto) {
  const mensaje = obtenerMensajeError(formulario);
  mensaje.textContent = texto;
  mensaje.hidden = false;
}

document.querySelectorAll(".formulario-modal").forEach((formulario) => {
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    obtenerMensajeError(formulario).hidden = true;

    const datos = new FormData(formulario);
    const esRegistro = formulario.closest(".modal").id === "modal-registro";
    let resultado;

    if (esRegistro) {
      if (datos.get("contrasena") !== datos.get("confirmar")) {
        mostrarError(formulario, "Las contraseñas no coinciden.");
        return;
      }
      resultado = registrarCuenta({
        nick: datos.get("nick"),
        correo: datos.get("correo"),
        contrasena: datos.get("contrasena"),
      });
    } else {
      resultado = iniciarSesion(datos.get("correo"), datos.get("contrasena"));
    }

    if (!resultado.ok) {
      mostrarError(formulario, resultado.mensaje);
      return;
    }

    guardarUsuario({ nick: resultado.cuenta.nick, rol: resultado.cuenta.rol });
    window.location.href = "frontend/pages/torneos.html";
  });
});

// Abre el modal si la URL trae ?abrir=login o ?abrir=registro (viene de otras páginas).
const modalPedido = new URLSearchParams(window.location.search).get("abrir");
if (modalPedido) {
  abrirModal(`modal-${modalPedido}`);
}

const nombresRol = {
  jugador: "Jugador",
  organizador: "Organizador",
  admin: "Administrador",
};

// Cuentas de prueba que se crean la primera vez, para poder probar cada rol.
const cuentasDePrueba = [
  { nick: "Organizador", correo: "organizador@arenagg.com", contrasena: "organizador123", rol: "organizador" },
  { nick: "Admin", correo: "admin@arenagg.com", contrasena: "admin12345", rol: "admin" },
  { nick: "Jugador", correo: "jugador@arenagg.com", contrasena: "jugador12345", rol: "jugador" }
];

// ----- Cuentas registradas (clave "cuentas" en localStorage) -----

function leerCuentas() {
  try {
    const cuentas = JSON.parse(localStorage.getItem("cuentas"));
    return Array.isArray(cuentas) ? cuentas : [];
  } catch {
    return [];
  }
}

function guardarCuentas(cuentas) {
  try {
    localStorage.setItem("cuentas", JSON.stringify(cuentas));
  } catch {
    // Sin almacenamiento disponible: las cuentas no se guardan.
  }
}

function sembrarCuentasDePrueba() {
  if (leerCuentas().length === 0) {
    guardarCuentas(cuentasDePrueba);
  }
}

// Crea una cuenta nueva. Devuelve { ok: true, cuenta } o { ok: false, mensaje }.
function registrarCuenta(datos) {
  const nick = datos.nick.trim();
  const correo = datos.correo.trim().toLowerCase();
  const cuentas = leerCuentas();

  if (datos.contrasena.length < 8) {
    return { ok: false, mensaje: "La contraseña debe tener 8 o más caracteres." };
  }
  if (cuentas.some((cuenta) => cuenta.nick.toLowerCase() === nick.toLowerCase())) {
    return { ok: false, mensaje: "Ese nombre de usuario ya está en uso." };
  }
  if (cuentas.some((cuenta) => cuenta.correo === correo)) {
    return { ok: false, mensaje: "Ese correo ya está registrado." };
  }

  const cuenta = { nick: nick, correo: correo, contrasena: datos.contrasena, rol: "jugador" };
  cuentas.push(cuenta);
  guardarCuentas(cuentas);
  return { ok: true, cuenta: cuenta };
}

// Revisa correo y contraseña. Devuelve { ok: true, cuenta } o { ok: false, mensaje }.
function iniciarSesion(correo, contrasena) {
  const correoLimpio = correo.trim().toLowerCase();
  const cuenta = leerCuentas().find(
    (item) => item.correo === correoLimpio && item.contrasena === contrasena
  );

  if (!cuenta) {
    return { ok: false, mensaje: "Correo o contraseña incorrectos." };
  }
  return { ok: true, cuenta: cuenta };
}

// ----- Sesión (clave "usuario": solo nick y rol, nunca la contraseña) -----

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

  const avatar = document.querySelector(".usuario-avatar");
  const nombre = document.querySelector(".usuario-nombre");
  const rol = document.querySelector(".usuario-rol");

  if (avatar) avatar.textContent = usuario.nick.charAt(0).toUpperCase();
  if (nombre) nombre.textContent = usuario.nick;
  if (rol) rol.textContent = nombresRol[usuario.rol] ?? usuario.rol;
}

document.addEventListener("DOMContentLoaded", () => {
  sembrarCuentasDePrueba();
  actualizarEncabezado();

  document.querySelectorAll("[data-cerrar-sesion]").forEach((boton) => {
    boton.addEventListener("click", cerrarSesion);
  });
});