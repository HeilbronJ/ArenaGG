// Dirección del backend. Si cambias el puerto en el .env, cámbialo aquí también.

const modales = document.querySelectorAll(".modal");
const botonesAbrir = document.querySelectorAll("[data-modal-open]");
const botonesCerrar = document.querySelectorAll("[data-modal-close]");
const botonesCambiar = document.querySelectorAll("[data-modal-switch]");

function cerrarModales() {
  modales.forEach((modal) => {
    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");
  });

  document.body.style.overflow = "";
}

function abrirModal(id) {
  const modal = document.getElementById(id);

  if (!modal) return;

  cerrarModales();

  modal.classList.add("is-visible");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

botonesAbrir.forEach((boton) => {
  boton.addEventListener("click", () => {
    const idModal = boton.dataset.modalOpen;

    if (idModal === "modal-solicitud-organizador") {
      const usuario = obtenerUsuario();

      if (!usuario) {
        abrirModal("modal-login");
        return;
      }

      if (usuario.rol !== "jugador") {
        alert("Solo los jugadores pueden solicitar el rol de organizador.");
        return;
      }
    }

    abrirModal(idModal);
  });
});

botonesCerrar.forEach((boton) => {
  boton.addEventListener("click", cerrarModales);
});

botonesCambiar.forEach((boton) => {
  boton.addEventListener("click", () => {
    abrirModal(boton.dataset.modalSwitch);
  });
});

// Cerrar al hacer clic fuera del contenido.
modales.forEach((modal) => {
  modal.addEventListener("click", (evento) => {
    if (evento.target === modal) {
      cerrarModales();
    }
  });
});

// Cerrar al presionar Escape.
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape") {
    cerrarModales();
  }
});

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

// Después de iniciar sesión: desde el inicio va a torneos; desde una página interna
// (carpeta frontend/pages) se queda en la misma página, sin repetir la ruta.
function irDespuesDeLogin() {
  const estaEnPaginas = window.location.pathname.includes("/frontend/pages/");

  if (!estaEnPaginas) {
    window.location.href = "frontend/pages/torneos.html";
    return;
  }

  const direccion = new URL(window.location.href);
  direccion.searchParams.delete("abrir");
  window.location.assign(direccion.toString());
}

document.querySelectorAll("#modal-login .formulario-modal, #modal-registro .formulario-modal").forEach((formulario) => {
  formulario.addEventListener("submit", async (evento) => {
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
      resultado = await llamarApi("/registro", {
        metodo: "POST",
        datos: {
          nick: datos.get("nick"),
          correo: datos.get("correo"),
          contrasena: datos.get("contrasena"),
        },
      });
    } else {
      resultado = await llamarApi("/login", {
        metodo: "POST",
        datos: {
          correo: datos.get("correo"),
          contrasena: datos.get("contrasena"),
        },
      });
    }

    if (!resultado.ok) {
      mostrarError(formulario, resultado.mensaje);
      return;
    }

    // El token se guarda ANTES que el usuario, porque guardarUsuario avisa a toda la página.
    guardarToken(resultado.token);
    guardarUsuario({
      nick: resultado.cuenta.nick,
      rol: resultado.cuenta.rol,
      correo: resultado.cuenta.correo,
      foto: resultado.cuenta.foto || "",
      banner: resultado.cuenta.banner || "",
    });
    irDespuesDeLogin();
  });
});

// Abre el modal si la URL trae ?abrir=login o ?abrir=registro (viene de otras páginas).
const modalPedido = new URLSearchParams(window.location.search).get("abrir");
if (modalPedido) {
  abrirModal(`modal-${modalPedido}`);
}

// Pone en el círculo la foto del usuario o, si no tiene, la inicial de su nombre.
function pintarAvatar(avatar, usuario) {
  avatar.replaceChildren();

  if (usuario.foto) {
    const foto = document.createElement("img");
    foto.className = "usuario-foto";
    foto.src = usuario.foto;
    foto.alt = "";
    avatar.appendChild(foto);
  } else {
    avatar.textContent = usuario.nick.charAt(0).toUpperCase();
  }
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

  // para obtener la ruta correcta de la pagina de administracion no importa desde donde estes
  function obtenerRutaPagina(nombrePagina) {
    const estaEnPaginas = window.location.pathname.includes("/frontend/pages/");

    return estaEnPaginas
      ? `./${nombrePagina}.html`
      : `frontend/pages/${nombrePagina}.html`;
  }

  // Enlace exclusivo según el rol del usuario.
  const elementoRol = document.querySelector("[data-enlace-rol]");
  const enlaceRol = elementoRol?.querySelector("a");

  if (elementoRol && enlaceRol) {
    const enlacesPorRol = {
      organizador: {
        texto: "Panel organizador",
        ruta: obtenerRutaPagina("pnl_organizador"),
      },
      admin: {
        texto: "Panel administrador",
        ruta: obtenerRutaPagina("pnl_admin"),
      },
    };

    const configuracion = enlacesPorRol[usuario?.rol];

    if (configuracion) {
      enlaceRol.textContent = configuracion.texto;
      enlaceRol.href = configuracion.ruta;
      elementoRol.hidden = false;
    } else {
      elementoRol.hidden = true;
    }
  }

  if (!usuario) return;

  const avatar = document.querySelector(".usuario-avatar");
  const nombre = document.querySelector(".usuario-nombre");
  const rol = document.querySelector(".usuario-rol");

  if (avatar) pintarAvatar(avatar, usuario);
  if (nombre) nombre.textContent = usuario.nick;
  if (rol) rol.textContent = nombreDelRol(usuario.rol);
}

// Cada vez que la sesión cambia (entrar o salir), se actualiza el encabezado.
document.addEventListener("sesion-cambiada", actualizarEncabezado);

document.addEventListener("DOMContentLoaded", () => {
  actualizarEncabezado();

  // Cualquier botón con data-cerrar-sesion (por ahora el del perfil) cierra la sesión.
  document.querySelectorAll("[data-cerrar-sesion]").forEach((boton) => {
    boton.addEventListener("click", cerrarSesion);
  });
});