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
async function llamarApi(ruta, { metodo = "GET", datos, formulario } = {}) {
  const cabeceras = {};
  const token = obtenerToken();
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let cuerpo;
  if (formulario) {
    cuerpo = formulario; // con archivos, el navegador pone solo el Content-Type
  } else if (datos !== undefined) {
    cabeceras["Content-Type"] = "application/json";
    cuerpo = JSON.stringify(datos);
  }

  try {
    const respuesta = await fetch(`${URL_API}${ruta}`, { method: metodo, headers: cabeceras, body: cuerpo });
    const resultado = await respuesta.json();

    // Token vencido o inválido: se cierra la sesión (perfil.js te lleva al inicio).
    if (respuesta.status === 401 && token) cerrarSesion();

    return resultado;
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

// Devuelve el nombre del rol para mostrarlo (por ejemplo "organizador" -> "Organizador").
function nombreDelRol(rol) {
  return nombresRol[rol] ?? rol;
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

// Guarda en el navegador los datos de la cuenta que devolvió el backend.
function guardarCuentaDelServidor(cuenta) {
  guardarUsuario({
    nick: cuenta.nick,
    rol: cuenta.rol,
    correo: cuenta.correo,
    foto: cuenta.foto || "",
    banner: cuenta.banner || "",
  });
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

// Limpieza única: borra las cuentas de la etapa anterior (guardaban contraseñas visibles).
try {
  localStorage.removeItem("cuentas");
  localStorage.removeItem("solicitudesOrganizador");
  localStorage.removeItem("indicaciones");
} catch {
  // Sin almacenamiento disponible.
}