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

  iniciarPestanas();
});