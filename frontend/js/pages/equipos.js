document.addEventListener("DOMContentLoaded", () => {
  const lista = document.querySelector("#lista-equipos");
  const mensajeVacio = document.querySelector("#equipos-vacio");
  const botonCrear = document.querySelector("#boton-crear-equipo");
  const plantilla = document.querySelector("#plantilla-equipo");
  const modal = document.querySelector("#modal-crear-equipo");
  const formulario = document.querySelector("#formulario-crear-equipo");
  const campoNombre = document.querySelector("#equipo-nombre");
  const campoImagen = document.querySelector("#equipo-imagen");
  const vistaPrevia = document.querySelector("#equipo-previa");
  const errorCrear = document.querySelector("#error-crear-equipo");

  // Esta página puede no tener la sección de equipos.
  if (!lista || !modal || !plantilla) return;

  let direccionPrevia = null;

  // ----- Tarjetas -----

  function crearTarjeta(equipo) {
    const tarjeta = plantilla.content.firstElementChild.cloneNode(true);

    tarjeta.querySelector(".equipo-nombre").textContent = equipo.nombre;
    tarjeta.querySelector(".equipo-miembros").textContent =
      `${equipo.miembros} ${equipo.miembros === 1 ? "miembro" : "miembros"}`;
    tarjeta.querySelector(".equipo-rol").textContent = equipo.es_lider ? "Líder" : "Miembro";
    tarjeta.querySelector(".equipo-ver").href = `equipo_detalle.html?id=${equipo.id}`;

    const imagen = tarjeta.querySelector(".equipo-imagen");
    const inicial = tarjeta.querySelector(".equipo-inicial");
    if (equipo.logo) {
      imagen.src = equipo.logo;
      imagen.alt = `Imagen del equipo ${equipo.nombre}`;
      imagen.hidden = false;
      inicial.hidden = true;
    } else {
      inicial.textContent = equipo.nombre.charAt(0).toUpperCase();
    }

    return tarjeta;
  }

  function pintarEquipos(equipos) {
    lista.querySelectorAll(".equipo-tarjeta").forEach((tarjeta) => tarjeta.remove());
    equipos.forEach((equipo) => lista.append(crearTarjeta(equipo)));
    mostrarVacio("Todavía no perteneces a ningún equipo.", equipos.length === 0);
  }

  function mostrarVacio(texto, visible) {
    if (!mensajeVacio) return;
    if (texto) mensajeVacio.textContent = texto;
    mensajeVacio.hidden = !visible;
  }

  function crearTarjeta(equipo) {
    const tarjeta = plantilla.content.firstElementChild.cloneNode(true);
    const miembros = `${equipo.miembros} ${equipo.miembros === 1 ? "miembro" : "miembros"}`;

    tarjeta.querySelector(".equipo-nombre").textContent = equipo.nombre;
    tarjeta.querySelector(".equipo-nombre").title = equipo.nombre;
    tarjeta.querySelector(".equipo-miembros").textContent = equipo.es_lider ? `${miembros} · Líder` : miembros;
    tarjeta.querySelector(".equipo-ver").href = `equipo_detalle.html?id=${equipo.id}`;

    // Misma función del perfil: foto si hay, o la primera letra del nombre.
    pintarAvatar(tarjeta.querySelector(".equipo-avatar"), { nick: equipo.nombre, foto: equipo.logo || "" });

    return tarjeta;
  }

  async function cargarEquipos() {
    if (!obtenerToken()) return;

    const resultado = await llamarApi("/yo/equipos");
    if (resultado.ok) {
      pintarEquipos(resultado.equipos);
    } else {
      mostrarVacio(resultado.mensaje || "No se pudieron cargar tus equipos.", true);
    }
  }

  // Solo las cuentas de jugador pueden crear equipos.
  function actualizarBoton() {
    const usuario = obtenerUsuario();
    botonCrear.hidden = !(usuario && usuario.rol === "jugador");
  }

  // ----- Formulario -----

  function mostrarError(texto) {
    errorCrear.textContent = texto;
    errorCrear.hidden = false;
  }

  function limpiarFormulario() {
    formulario.reset();
    errorCrear.hidden = true;
    vistaPrevia.hidden = true;
    if (direccionPrevia) {
      URL.revokeObjectURL(direccionPrevia);
      direccionPrevia = null;
    }
  }

  // Recorta la imagen a un cuadrado centrado y la reduce, para que pese poco.
  function recortarCuadrado(archivo, lado) {
    return new Promise((resolver, rechazar) => {
      const direccion = URL.createObjectURL(archivo);
      const imagen = new Image();

      imagen.onload = () => {
        URL.revokeObjectURL(direccion);
        const corte = Math.min(imagen.width, imagen.height);
        const lienzo = document.createElement("canvas");
        lienzo.width = lado;
        lienzo.height = lado;
        lienzo.getContext("2d").drawImage(
          imagen,
          (imagen.width - corte) / 2, (imagen.height - corte) / 2, corte, corte,
          0, 0, lado, lado
        );
        lienzo.toBlob(
          (blob) => (blob ? resolver(blob) : rechazar(new Error("No se pudo procesar la imagen."))),
          "image/jpeg",
          0.85
        );
      };

      imagen.onerror = () => {
        URL.revokeObjectURL(direccion);
        rechazar(new Error("No se pudo leer la imagen."));
      };

      imagen.src = direccion;
    });
  }

  // Cada vez que se abre el modal empieza limpio.
  botonCrear.addEventListener("click", limpiarFormulario);

  // Vista previa de la imagen elegida.
  campoImagen.addEventListener("change", () => {
    const archivo = campoImagen.files[0];
    errorCrear.hidden = true;

    if (direccionPrevia) {
      URL.revokeObjectURL(direccionPrevia);
      direccionPrevia = null;
    }
    vistaPrevia.hidden = true;
    if (!archivo) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      campoImagen.value = "";
      mostrarError("La imagen debe ser JPG, PNG o WebP.");
      return;
    }

    direccionPrevia = URL.createObjectURL(archivo);
    vistaPrevia.src = direccionPrevia;
    vistaPrevia.hidden = false;
  });

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    errorCrear.hidden = true;

    const nombre = campoNombre.value.trim();
    if (nombre.length < 3) {
      mostrarError("El nombre del equipo debe tener al menos 3 caracteres.");
      campoNombre.focus();
      return;
    }

    // Bloquea el botón mientras se envía, para que un doble clic no cree dos equipos.
    const botonEnviar = formulario.querySelector('[type="submit"]');
    botonEnviar.disabled = true;

    try {
      const datos = new FormData();
      datos.append("nombre", nombre);

      const archivo = campoImagen.files[0];
      if (archivo) {
        datos.append("imagen", await recortarCuadrado(archivo, 256), "equipo.jpg");
      }

      const resultado = await llamarApi("/equipos", { metodo: "POST", formulario: datos });
      if (!resultado.ok) {
        mostrarError(resultado.mensaje);
        return;
      }

      // El equipo nuevo aparece de primero y el modal se cierra con su propio botón de cerrar.
      const boton = lista.querySelector(".equipo-nuevo");
      const tarjetaNueva = crearTarjeta(resultado.equipo);
      if (boton) {
        boton.after(tarjetaNueva);
      } else {
        lista.prepend(tarjetaNueva);
      }
      mostrarVacio("", false);
      modal.querySelector("[data-modal-close]").click();
    } catch (error) {
      mostrarError(error.message);
    } finally {
      botonEnviar.disabled = false;
    }
  });

  document.addEventListener("equipos-cambiados", cargarEquipos);
  document.addEventListener("sesion-cambiada", actualizarBoton);
  actualizarBoton();
  cargarEquipos();
});