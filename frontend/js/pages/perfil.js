// ArenaGG - perfil.js
// Página de perfil (frontend/pages/perfil.html).
// Muestra los datos de la sesión y maneja las secciones (pestañas).
// Para agregar una sección nueva solo hay que tocar el HTML (ver perfil.html).

// Pone el banner del usuario si tiene uno; si no, queda el fondo por defecto.
function pintarBanner(contenedor, usuario) {
  if (!contenedor) return;

  const anterior = contenedor.querySelector(".perfil-banner-imagen");
  if (anterior) anterior.remove();

  if (!usuario.banner) return;

  const imagen = document.createElement("img");
  imagen.className = "perfil-banner-imagen";
  imagen.src = usuario.banner;
  imagen.alt = "";
  contenedor.prepend(imagen);
}

// Dibuja la parte de arriba del perfil: banner, foto, nombre y rol.
function pintarCabecera() {
  const usuario = obtenerUsuario();
  if (!usuario) return;

  // Cada parte se dibuja solo si existe en el HTML, para que una no frene a las demás.
  const avatar = document.querySelector(".perfil-avatar");
  const nombre = document.querySelector(".perfil-nombre");
  const rol = document.querySelector(".perfil-rol");

  pintarBanner(document.querySelector(".perfil-banner"), usuario);
  if (avatar) pintarAvatar(avatar, usuario);
  if (nombre) nombre.textContent = usuario.nick;
  if (rol) rol.textContent = nombreDelRol(usuario.rol);
}

document.addEventListener("DOMContentLoaded", () => {
  // El perfil es solo para quien tiene sesión: si no, se abre el login en el inicio.
  if (!obtenerUsuario()) {
    window.location.href = "../../index.html?abrir=login";
    return;
  }

  pintarCabecera();
  sincronizarUsuario();

  // Si la sesión cambia: sin sesión vuelve al inicio; con sesión se actualiza la cabecera
  // (por ejemplo, después de cambiar el nombre, la foto o el banner).
  document.addEventListener("sesion-cambiada", () => {
    if (!obtenerUsuario()) {
      window.location.href = "../../index.html";
    } else {
      pintarCabecera();
    }
  });

  // ----- Secciones (pestañas) -----
  // Cada botón con data-pestana="x" muestra el panel con data-panel="x".
  const pestanas = document.querySelectorAll("[data-pestana]");
  const paneles = document.querySelectorAll("[data-panel]");

  function mostrarPestana(nombre) {
    pestanas.forEach((pestana) => {
      const activa = pestana.dataset.pestana === nombre;
      pestana.setAttribute("aria-selected", String(activa));
      pestana.classList.toggle("pestana-activa", activa);
    });
    paneles.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== nombre;
    });
  }

  pestanas.forEach((pestana) => {
    pestana.addEventListener("click", () => {
      mostrarPestana(pestana.dataset.pestana);
      // Deja la sección en la dirección (perfil.html#torneos) para que al recargar no se pierda.
      history.replaceState(null, "", `#${pestana.dataset.pestana}`);
    });
  });

  // Abre la sección que pida la dirección (perfil.html#notificaciones) o la primera.
  const pedida = window.location.hash.slice(1);
  const existe = Array.from(pestanas).some((pestana) => pestana.dataset.pestana === pedida);
  mostrarPestana(existe ? pedida : pestanas[0].dataset.pestana);
});