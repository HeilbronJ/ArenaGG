// ArenaGG - configuracion.js
// Sección "Configuración" del perfil: foto, banner, datos de la cuenta, contraseña,
// cerrar sesión y eliminar cuenta. Necesita sesion.js, encabezado.js y perfil.js cargados antes.

// Lee una imagen, la recorta al tamaño pedido (como "cover") y la devuelve como archivo (Blob) listo para enviar al servidor
// (data URL) listo para guardar en la memoria del navegador.
function leerImagen(archivo, ancho, alto) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onerror = () => rechazar(new Error("No se pudo leer el archivo."));
    lector.onload = () => {
      const imagen = new Image();
      imagen.onerror = () => rechazar(new Error("El archivo no es una imagen válida."));
      imagen.onload = () => {
        const lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;
        const contexto = lienzo.getContext("2d");

        // Escala la imagen para llenar todo el lienzo y recorta lo que sobra por el centro.
        const escala = Math.max(ancho / imagen.width, alto / imagen.height);
        const anchoFinal = imagen.width * escala;
        const altoFinal = imagen.height * escala;
        contexto.fillStyle = "#010101";
        contexto.fillRect(0, 0, ancho, alto);
        contexto.drawImage(imagen, (ancho - anchoFinal) / 2, (alto - altoFinal) / 2, anchoFinal, altoFinal);

        lienzo.toBlob(
          (blob) => (blob ? resolver(blob) : rechazar(new Error("No se pudo procesar la imagen."))),
          "image/jpeg",
          0.85
        );
      };
      imagen.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  // Si no hay sesión, perfil.js ya manda al inicio.
  if (!obtenerUsuario()) return;

  // ----- Elementos del HTML -----
  const vistaFoto = document.querySelector("#config-foto-vista");
  const entradaFoto = document.querySelector("#config-foto");
  const botonQuitarFoto = document.querySelector("#config-quitar-foto");
  const mensajeFoto = document.querySelector("#mensaje-foto");

  const vistaBanner = document.querySelector("#config-banner-vista");
  const entradaBanner = document.querySelector("#config-banner");
  const botonQuitarBanner = document.querySelector("#config-quitar-banner");
  const mensajeBanner = document.querySelector("#mensaje-banner");

  const formularioDatos = document.querySelector("#formulario-datos");
  const campoNick = document.querySelector("#config-nick");
  const campoCorreo = document.querySelector("#config-correo");
  const mensajeDatos = document.querySelector("#mensaje-datos");

  const formularioContrasena = document.querySelector("#formulario-contrasena");
  const mensajeContrasena = document.querySelector("#mensaje-contrasena");

  const botonEliminar = document.querySelector("#config-eliminar");
  const mensajeEliminar = document.querySelector("#mensaje-eliminar");

  // Muestra un mensaje de éxito o de error debajo de cada bloque.
  function mostrarMensaje(elemento, texto, esError) {
    elemento.textContent = texto;
    elemento.classList.toggle("mensaje-error", esError);
    elemento.classList.toggle("mensaje-exito", !esError);
    elemento.hidden = false;
  }

  // Actualiza las vistas previas y los campos con los datos actuales de la cuenta.
  function pintarVistasPrevias() {
    const usuario = obtenerUsuario();
    if (!usuario) return;

    pintarAvatar(vistaFoto, usuario);
    pintarBanner(vistaBanner, usuario);
    campoNick.value = usuario.nick;
    campoCorreo.value = usuario.correo ?? "";
    botonQuitarFoto.hidden = !usuario.foto;
    botonQuitarBanner.hidden = !usuario.banner;
  }

  // Cambia la foto o el banner: valida el archivo, lo recorta y lo envía al backend.
  async function cambiarImagen(entrada, campo, ancho, alto, mensaje) {
    const archivo = entrada.files[0];
    entrada.value = ""; // así se puede elegir la misma imagen otra vez
    if (!archivo) return;

    if (!archivo.type.startsWith("image/")) {
      mostrarMensaje(mensaje, "El archivo debe ser una imagen (JPG, PNG o WebP).", true);
      return;
    }

    try {
      const imagen = await leerImagen(archivo, ancho, alto);
      const formulario = new FormData();
      formulario.append("imagen", imagen, `${campo}.jpg`);

      const resultado = await llamarApi(`/yo/${campo}`, { metodo: "PUT", formulario });
      if (resultado.ok) {
        guardarCuentaDelServidor(resultado.cuenta);
        mostrarMensaje(mensaje, "Imagen actualizada.", false);
      } else {
        mostrarMensaje(mensaje, resultado.mensaje, true);
      }
    } catch (error) {
      mostrarMensaje(mensaje, error.message, true);
    }
  }

  // Quita la foto o el banner (los deja vacíos).
  async function quitarImagen(campo, mensaje) {
    const resultado = await llamarApi(`/yo/${campo}`, { metodo: "DELETE" });
    if (resultado.ok) {
      guardarCuentaDelServidor(resultado.cuenta);
      mostrarMensaje(mensaje, "Imagen eliminada.", false);
    } else {
      mostrarMensaje(mensaje, resultado.mensaje, true);
    }
  }

  // ----- Foto y banner -----
  entradaFoto.addEventListener("change", () => cambiarImagen(entradaFoto, "foto", 320, 320, mensajeFoto));
  entradaBanner.addEventListener("change", () => cambiarImagen(entradaBanner, "banner", 1400, 400, mensajeBanner));
  botonQuitarFoto.addEventListener("click", () => quitarImagen("foto", mensajeFoto));
  botonQuitarBanner.addEventListener("click", () => quitarImagen("banner", mensajeBanner));

  // ----- Nombre de usuario -----
  formularioDatos.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const resultado = await llamarApi("/yo", { metodo: "PUT", datos: { nick: campoNick.value } });

    if (resultado.ok) {
      guardarCuentaDelServidor(resultado.cuenta);
      mostrarMensaje(mensajeDatos, "Nombre de usuario actualizado.", false);
    } else {
      mostrarMensaje(mensajeDatos, resultado.mensaje, true);
    }
  });

  // ----- Contraseña -----
  formularioContrasena.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const datos = new FormData(formularioContrasena);

    if (datos.get("nueva") !== datos.get("confirmar")) {
      mostrarMensaje(mensajeContrasena, "Las contraseñas nuevas no coinciden.", true);
      return;
    }

    const resultado = await llamarApi("/yo/contrasena", {
      metodo: "PUT",
      datos: { actual: datos.get("actual"), nueva: datos.get("nueva") },
    });

    if (resultado.ok) {
      formularioContrasena.reset();
      mostrarMensaje(mensajeContrasena, "Contraseña actualizada.", false);
    } else {
      mostrarMensaje(mensajeContrasena, resultado.mensaje, true);
    }
  });

  // ----- Desactivar cuenta (perfil.js vuelve al inicio cuando se cierra la sesión) -----
  botonEliminar.addEventListener("click", async () => {
    const seguro = window.confirm("¿Seguro que quieres desactivar tu cuenta? Dejarás de poder entrar hasta que un administrador la reactive.");
    if (!seguro) return;

    const resultado = await llamarApi("/yo", { metodo: "DELETE" });

    if (resultado.ok) {
      cerrarSesion();
    } else {
      mostrarMensaje(mensajeEliminar, resultado.mensaje, true);
    }
  });

  // Cada cambio de la cuenta actualiza las vistas previas de esta sección.
  document.addEventListener("sesion-cambiada", pintarVistasPrevias);
  pintarVistasPrevias();
});