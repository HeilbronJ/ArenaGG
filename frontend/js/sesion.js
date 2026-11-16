// ArenaGG - sesion.js
// Cuentas y sesión simuladas con la memoria del navegador (localStorage).
// Este archivo NO toca el HTML: solo guarda y lee datos.
// Lo que cambia en el encabezado lo maneja encabezado.js.
// SOLO PARA PRUEBAS: aquí la contraseña se guarda sin proteger. Con el backend,
// las contraseñas se guardan cifradas (contrasena_hash) y nunca en el navegador.

const nombresRol = {
  jugador: "Jugador",
  organizador: "Organizador",
  admin: "Administrador",
};

// Cuentas de prueba que se crean la primera vez, para poder probar cada rol.
const cuentasDePrueba = [
  { nick: "Organizador", correo: "organizador@arenagg.com", contrasena: "organizador123", rol: "organizador" },
  { nick: "Admin", correo: "admin@arenagg.com", contrasena: "admin12345", rol: "admin" },
  { nick: "Jugador", correo: "jugador@arenagg.com", contrasena: "jugador12345", rol: "jugador" },
];

// Devuelve el nombre del rol para mostrarlo (por ejemplo "organizador" -> "Organizador").
function nombreDelRol(rol) {
  return nombresRol[rol] ?? rol;
}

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

// Agrega las cuentas de prueba que todavía no existan (se identifican por el correo).
function sembrarCuentasDePrueba() {
  const cuentas = leerCuentas();
  const faltantes = cuentasDePrueba.filter(
    (prueba) => !cuentas.some((cuenta) => cuenta.correo === prueba.correo)
  );

  if (faltantes.length > 0) {
    guardarCuentas([...cuentas, ...faltantes]);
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

// ----- Sesión (clave "usuario": nick, rol y correo; nunca la contraseña) -----
// Cada cambio avisa con el evento "sesion-cambiada" para que el resto de la página reaccione.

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
  document.dispatchEvent(new Event("sesion-cambiada"));
}

function cerrarSesion() {
  try {
    localStorage.removeItem("usuario");
  } catch {
    // Sin almacenamiento disponible.
  }
  document.dispatchEvent(new Event("sesion-cambiada"));
}

sembrarCuentasDePrueba();