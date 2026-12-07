// ArenaGG - sesion.js
// Cuentas y sesión simuladas con la memoria del navegador (localStorage).
// Este archivo NO toca el HTML: solo guarda y lee datos.
// Lo que cambia en el encabezado lo maneja encabezado.js.
// SOLO PARA PRUEBAS: aquí la contraseña se guarda sin proteger. Con el backend,
// las contraseñas se guardan cifradas (contrasena_hash) y nunca en el navegador.

// Dirección del backend (la usan todas las páginas).
const URL_API = "http://localhost:3000/api";

// ----- Token de sesión (clave "token" en localStorage) -----
function obtenerToken() {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
}

function guardarToken(token) {
  try {
    localStorage.setItem("token", token);
  } catch {
    // Sin almacenamiento disponible: la sesión no se guarda.
  }
}

// Llama al backend. Si hay token, lo manda en la cabecera Authorization.
// Devuelve siempre un objeto { ok, mensaje, ... }; nunca lanza error.
async function llamarApi(ruta, { metodo = "GET", datos } = {}) {
  const cabeceras = {};
  const token = obtenerToken();
  if (token) cabeceras.Authorization = `Bearer ${token}`;
  if (datos !== undefined) cabeceras["Content-Type"] = "application/json";

  try {
    const respuesta = await fetch(`${URL_API}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: datos !== undefined ? JSON.stringify(datos) : undefined,
    });
    return await respuesta.json();
  } catch {
    return { ok: false, sinConexion: true, mensaje: "No se pudo conectar con el servidor." };
  }
}

// Pregunta al backend quién es el dueño del token y actualiza el usuario guardado.
// Si el token no sirve (venció, la cuenta se desactivó), cierra la sesión.
async function sincronizarUsuario() {
  if (!obtenerToken()) {
    cerrarSesion();
    return;
  }

  const resultado = await llamarApi("/yo");

  if (resultado.ok) {
    guardarUsuario({
      nick: resultado.cuenta.nick,
      rol: resultado.cuenta.rol,
      correo: resultado.cuenta.correo,
      foto: resultado.cuenta.foto || "",
      banner: resultado.cuenta.banner || "",
    });
  } else if (!resultado.sinConexion) {
    cerrarSesion();
  }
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
    return true;
  } catch (error) {
    console.error("Error al guardar las cuentas:", error);
    return false;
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
    localStorage.removeItem("token");
  } catch {
    // Sin almacenamiento disponible.
  }
  document.dispatchEvent(new Event("sesion-cambiada"));
}

// ----- Cambios en la cuenta con la sesión iniciada -----

// Cambia datos de la cuenta: nick, foto o banner. Devuelve { ok: true } o { ok: false, mensaje }.
// Cambia datos de la cuenta: nick, foto o banner. Devuelve { ok: true } o { ok: false, mensaje }.
function actualizarCuenta(cambios) {
  const usuario = obtenerUsuario();

  if (!usuario) {
    return { ok: false, mensaje: "No hay una sesión iniciada." };
  }

  const cuentas = leerCuentas();

  const posicion = cuentas.findIndex(
    (cuenta) => cuenta.correo === usuario.correo
  );

  if (posicion === -1) {
    return {
      ok: false,
      mensaje: "No se encontró la cuenta. Inicia sesión de nuevo."
    };
  }

  if (cambios.nick !== undefined) {
    const nick = cambios.nick.trim();

    if (nick.length === 0) {
      return {
        ok: false,
        mensaje: "El nombre de usuario no puede estar vacío."
      };
    }

    const repetido = cuentas.some(
      (cuenta, lugar) =>
        lugar !== posicion &&
        cuenta.nick.toLowerCase() === nick.toLowerCase()
    );

    if (repetido) {
      return {
        ok: false,
        mensaje: "Ese nombre de usuario ya está en uso."
      };
    }

    cambios = { ...cambios, nick };
  }

  cuentas[posicion] = {
    ...cuentas[posicion],
    ...cambios
  };

  if (!guardarCuentas(cuentas)) {
    return {
      ok: false,
      mensaje: "No se pudo guardar. Prueba con una imagen más pequeña."
    };
  }

  guardarUsuario(cuentas[posicion]);

  return { ok: true };
}

// Cambia la contraseña si la actual es correcta y la nueva tiene 8 o más caracteres.
function cambiarContrasena(actual, nueva) {
  const usuario = obtenerUsuario();
  if (!usuario) return { ok: false, mensaje: "No hay una sesión iniciada." };

  const cuentas = leerCuentas();
  const cuenta = cuentas.find((item) => item.correo === usuario.correo);
  if (!cuenta) return { ok: false, mensaje: "No se encontró la cuenta. Inicia sesión de nuevo." };

  if (cuenta.contrasena !== actual) {
    return { ok: false, mensaje: "La contraseña actual no es correcta." };
  }
  if (nueva.length < 8) {
    return { ok: false, mensaje: "La nueva contraseña debe tener 8 o más caracteres." };
  }

  cuenta.contrasena = nueva;
  if (!guardarCuentas(cuentas)) {
    return { ok: false, mensaje: "No se pudo guardar el cambio." };
  }
  return { ok: true };
}

// Borra la cuenta con la sesión iniciada y cierra la sesión.
function eliminarCuenta() {
  const usuario = obtenerUsuario();
  if (!usuario) return;

  guardarCuentas(leerCuentas().filter((cuenta) => cuenta.correo !== usuario.correo));
  cerrarSesion();
}

sembrarCuentasDePrueba();