// ArenaGG - equipo.js
// Página de detalle de un equipo (frontend/pages/equipo.html?id=...).
// Pide los datos a GET /api/equipos/:id y pinta la cabecera, los miembros, las estadísticas y los ajustes.
// Lo que ve cada persona depende de si es miembro o líder (atributos data-solo-miembro y data-solo-lider).
// Incluye: salir del equipo, añadir miembros (buscar e invitar) y la configuración del equipo (solo líder).

document.addEventListener("DOMContentLoaded", () => {
  const idEquipo = new URLSearchParams(window.location.search).get("id");
  const tokenAlCargar = obtenerToken();

  // ----- Elementos de la página -----
  const cabecera = document.querySelector("#equipo-cabecera");
  const contenido = document.querySelector("#equipo-contenido");
  const aviso = document.querySelector("#equipo-no-encontrado");
  const listaMiembros = document.querySelector("#lista-miembros");
  const plantillaMiembro = document.querySelector("#plantilla-miembro");
  const botonAnadir = document.querySelector("#boton-anadir-miembro");

  // Salir del equipo
  const campoNuevoLider = document.querySelector("#campo-nuevo-lider");
  const selectorLider = document.querySelector("#config-nuevo-lider");
  const textoSalir = document.querySelector("#texto-salir-equipo");
  const botonSalir = document.querySelector("#config-salir-equipo");
  const mensajeSalir = document.querySelector("#mensaje-salir-equipo");

  // Configuración del equipo (solo líder)
  const formularioDatos = document.querySelector("#formulario-equipo-datos");
  const campoNombre = document.querySelector("#config-equipo-nombre");
  const mensajeDatos = document.querySelector("#mensaje-equipo-datos");
  const logoVista = document.querySelector("#config-equipo-logo-vista");
  const entradaLogo = document.querySelector("#config-equipo-logo");
  const botonQuitarLogo = document.querySelector("#config-quitar-equipo-logo");
  const mensajeLogo = document.querySelector("#mensaje-equipo-logo");
  const bannerVista = document.querySelector("#config-banner-vista");
  const entradaBanner = document.querySelector("#config-banner");
  const botonQuitarBanner = document.querySelector("#config-quitar-banner");
  const mensajeBanner = document.querySelector("#mensaje-banner");
  const botonDesactivar = document.querySelector("#config-desactivar-equipo");
  const mensajeDesactivar = document.querySelector("#mensaje-desactivar-equipo");

  let datos = null; // última respuesta del backend

  // ----- Utilidades -----

  function formatearFecha(texto) {
    const fecha = new Date(`${texto}T00:00:00`);
    return fecha.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
  }

  function mostrarMensaje(elemento, texto, esError) {
    if (!elemento) return;
    elemento.textContent = texto;
    elemento.classList.toggle("mensaje-error", esError);
    elemento.classList.toggle("mensaje-exito", !esError);
    elemento.hidden = false;
  }

  // Agrega un evento solo si el elemento existe en el HTML, para que una pieza que falte no frene a las demás.
  function escuchar(elemento, evento, funcion) {
    if (elemento) elemento.addEventListener(evento, funcion);
  }

  // Si el equipo no existe o no se pudo cargar, se esconde la página y se muestra el aviso.
  function mostrarAviso(texto) {
    cabecera.hidden = true;
    contenido.hidden = true;
    aviso.querySelector(".panel-texto").textContent = texto;
    aviso.hidden = false;
  }

  // Pone una imagen de banner dentro de un contenedor; si no hay, queda el fondo por defecto.
  function pintarBannerEn(contenedor, direccion) {
    if (!contenedor) return;

    const anterior = contenedor.querySelector(".perfil-banner-imagen");
    if (anterior) anterior.remove();
    if (!direccion) return;

    const imagen = document.createElement("img");
    imagen.className = "perfil-banner-imagen";
    imagen.src = direccion;
    imagen.alt = "";
    contenedor.prepend(imagen);
  }

  // Recorta la imagen para que llene exactamente ancho x alto (como object-fit: cover) y la reduce.
  function recortarImagen(archivo, ancho, alto) {
    return new Promise((resolver, rechazar) => {
      const direccion = URL.createObjectURL(archivo);
      const imagen = new Image();

      imagen.onload = () => {
        URL.revokeObjectURL(direccion);
        const escala = Math.max(ancho / imagen.width, alto / imagen.height);
        const corteAncho = ancho / escala;
        const corteAlto = alto / escala;

        const lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;
        lienzo.getContext("2d").drawImage(
          imagen,
          (imagen.width - corteAncho) / 2, (imagen.height - corteAlto) / 2, corteAncho, corteAlto,
          0, 0, ancho, alto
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

  // ----- Pintar la página -----

  function pintarCabecera(equipo) {
    document.title = `ArenaGG | ${equipo.nombre}`;

    pintarAvatar(cabecera.querySelector(".perfil-avatar"), { nick: equipo.nombre, foto: equipo.logo || "" });
    cabecera.querySelector(".perfil-nombre").textContent = equipo.nombre;

    const total = `${equipo.miembros_total} ${equipo.miembros_total === 1 ? "miembro" : "miembros"}`;
    cabecera.querySelector(".perfil-rol").textContent = `${total} · creado el ${formatearFecha(equipo.creado_en)}`;

    pintarBannerEn(cabecera, equipo.banner);
  }

  function pintarMiembros(miembros) {
    listaMiembros.querySelectorAll(".miembro-tarjeta").forEach((tarjeta) => tarjeta.remove());

    miembros.forEach((miembro) => {
      const tarjeta = plantillaMiembro.content.firstElementChild.cloneNode(true);

      pintarAvatar(tarjeta.querySelector(".miembro-avatar"), { nick: miembro.nick, foto: miembro.foto || "" });

      const nombre = tarjeta.querySelector(".miembro-nombre");
      nombre.textContent = miembro.nick;
      nombre.title = miembro.nick;

      const rango = tarjeta.querySelector(".miembro-rango");
      rango.textContent = miembro.es_lider ? "Líder" : "Miembro";
      rango.classList.toggle("miembro-rango-lider", miembro.es_lider);

      listaMiembros.append(tarjeta);
    });

    // El botón de añadir miembro siempre queda al final.
    if (botonAnadir) listaMiembros.prepend(botonAnadir);
  }

  function pintarEstadisticas(estadisticas) {
    document.querySelectorAll("[data-estadistica]").forEach((elemento) => {
      elemento.textContent = String(estadisticas[elemento.dataset.estadistica] ?? 0);
    });
  }

  // Muestra u oculta lo que depende del rol de quien mira.
  function aplicarRoles(yo) {
    document.querySelectorAll("[data-solo-miembro]").forEach((elemento) => {
      elemento.hidden = !yo.es_miembro;
    });
    document.querySelectorAll("[data-solo-lider]").forEach((elemento) => {
      elemento.hidden = !yo.es_lider;
    });
  }

  // Muestra en Configuración los datos actuales del equipo (nombre, imagen y banner).
  function pintarConfiguracion(equipo) {
    if (campoNombre) campoNombre.value = equipo.nombre;
    if (logoVista) pintarAvatar(logoVista, { nick: equipo.nombre, foto: equipo.logo || "" });
    if (botonQuitarLogo) botonQuitarLogo.hidden = !equipo.logo;
    pintarBannerEn(bannerVista, equipo.banner);
    if (botonQuitarBanner) botonQuitarBanner.hidden = !equipo.banner;
  }

  function prepararAjustes(equipo, miembros, yo) {
    pintarConfiguracion(equipo);

    // Salir del equipo: si eres líder y hay más miembros, eliges quién ocupa tu lugar.
    const candidatos = yo.es_lider ? miembros.filter((miembro) => !miembro.es_lider) : [];

    selectorLider.replaceChildren(new Option("Elige un miembro", ""));
    candidatos.forEach((miembro) => {
      selectorLider.append(new Option(miembro.nick, String(miembro.usuario_id)));
    });
    campoNuevoLider.hidden = candidatos.length === 0;
    mensajeSalir.hidden = true;

    if (!yo.es_lider) {
      textoSalir.textContent = "Dejarás de pertenecer a este equipo.";
    } else if (candidatos.length > 0) {
      textoSalir.textContent = "Como líder, elige quién ocupará tu lugar antes de salir del equipo.";
    } else {
      textoSalir.textContent = "Eres el único miembro: si sales, el equipo se desactivará.";
    }
  }

  // ----- Cargar el equipo -----

  async function cargarEquipo() {
    if (!/^\d+$/.test(idEquipo || "")) {
      mostrarAviso("Falta indicar qué equipo quieres ver.");
      return;
    }

    const resultado = await llamarApi(`/equipos/${idEquipo}`);
    if (!resultado.ok) {
      mostrarAviso(resultado.mensaje);
      return;
    }

    datos = resultado;
    aviso.hidden = true;
    cabecera.hidden = false;
    contenido.hidden = false;

    pintarCabecera(resultado.equipo);
    pintarMiembros(resultado.miembros);
    pintarEstadisticas(resultado.estadisticas);
    aplicarRoles(resultado.yo);
    prepararAjustes(resultado.equipo, resultado.miembros, resultado.yo);

    // Las pestañas se inician al final, cuando ya se sabe cuáles puede ver esta persona.
    iniciarPestanas();
  }

  // ----- Configuración del equipo (solo líder) -----

  // Aplica a la página los datos nuevos del equipo que devolvió el backend (nombre, imagen y banner).
  function aplicarEquipo(cambios) {
    datos.equipo = { ...datos.equipo, ...cambios };
    pintarCabecera(datos.equipo);
    pintarConfiguracion(datos.equipo);
  }

  // Nombre del equipo
  escuchar(formularioDatos, "submit", async (evento) => {
    evento.preventDefault();

    const resultado = await llamarApi(`/equipos/${idEquipo}`, {
      metodo: "PUT",
      datos: { nombre: campoNombre.value },
    });

    if (resultado.ok) {
      aplicarEquipo(resultado.equipo);
      mostrarMensaje(mensajeDatos, "Nombre del equipo actualizado.", false);
    } else {
      mostrarMensaje(mensajeDatos, resultado.mensaje, true);
    }
  });

  // Cambia la imagen o el banner: valida el archivo, lo recorta y lo envía al backend.
  // "campo" es "logo" o "banner" y forma parte de la ruta: PUT /api/equipos/:id/logo o /banner.
  async function cambiarImagen(entrada, campo, ancho, alto, mensaje) {
    const archivo = entrada.files[0];
    entrada.value = ""; // así se puede elegir la misma imagen otra vez
    if (!archivo) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      mostrarMensaje(mensaje, "La imagen debe ser JPG, PNG o WebP.", true);
      return;
    }

    try {
      const imagen = await recortarImagen(archivo, ancho, alto);
      const formulario = new FormData();
      formulario.append("imagen", imagen, `${campo}.jpg`);

      const resultado = await llamarApi(`/equipos/${idEquipo}/${campo}`, { metodo: "PUT", formulario });
      if (resultado.ok) {
        aplicarEquipo(resultado.equipo);
        mostrarMensaje(mensaje, "Imagen actualizada.", false);
      } else {
        mostrarMensaje(mensaje, resultado.mensaje, true);
      }
    } catch (error) {
      mostrarMensaje(mensaje, error.message, true);
    }
  }

  async function quitarImagen(campo, mensaje) {
    const resultado = await llamarApi(`/equipos/${idEquipo}/${campo}`, { metodo: "DELETE" });
    if (resultado.ok) {
      aplicarEquipo(resultado.equipo);
      mostrarMensaje(mensaje, "Imagen eliminada.", false);
    } else {
      mostrarMensaje(mensaje, resultado.mensaje, true);
    }
  }

  escuchar(entradaLogo, "change", () => cambiarImagen(entradaLogo, "logo", 256, 256, mensajeLogo));
  escuchar(botonQuitarLogo, "click", () => quitarImagen("logo", mensajeLogo));
  escuchar(entradaBanner, "change", () => cambiarImagen(entradaBanner, "banner", 1400, 400, mensajeBanner));
  escuchar(botonQuitarBanner, "click", () => quitarImagen("banner", mensajeBanner));

  // Desactivar el equipo
  escuchar(botonDesactivar, "click", async () => {
    const seguro = window.confirm(
      "¿Seguro que quieres desactivar el equipo? Dejará de mostrarse y de poder inscribirse a torneos hasta que un administrador lo reactive."
    );
    if (!seguro) return;

    botonDesactivar.disabled = true;
    const resultado = await llamarApi(`/equipos/${idEquipo}`, { metodo: "DELETE" });
    botonDesactivar.disabled = false;

    if (resultado.ok) {
      window.location.href = "perfil.html#equipos";
    } else {
      mostrarMensaje(mensajeDesactivar, resultado.mensaje, true);
    }
  });

  // ----- Salir del equipo -----

  botonSalir.addEventListener("click", async () => {
    if (!datos) return;

    const { yo, miembros } = datos;
    const hayCandidatos = yo.es_lider && miembros.some((miembro) => !miembro.es_lider);
    let pregunta = "¿Seguro que quieres salir del equipo?";
    let cuerpo = {};

    if (hayCandidatos) {
      if (!selectorLider.value) {
        mostrarMensaje(mensajeSalir, "Elige quién será el nuevo líder antes de salir.", true);
        selectorLider.focus();
        return;
      }
      cuerpo = { nuevo_lider_id: Number(selectorLider.value) };
      pregunta = `¿Seguro que quieres salir? ${selectorLider.selectedOptions[0].text} será el nuevo líder del equipo.`;
    } else if (yo.es_lider) {
      pregunta = "Eres el único miembro: si sales, el equipo se desactivará. ¿Seguro que quieres continuar?";
    }

    if (!window.confirm(pregunta)) return;

    botonSalir.disabled = true;
    const resultado = await llamarApi(`/equipos/${idEquipo}/salir`, { metodo: "POST", datos: cuerpo });
    botonSalir.disabled = false;

    if (resultado.ok) {
      window.location.href = "perfil.html#equipos";
    } else {
      mostrarMensaje(mensajeSalir, resultado.mensaje, true);
    }
  });

  // ----- Añadir miembro: buscar jugadores e invitarlos -----
  const formularioBuscar = document.querySelector("#formulario-buscar-jugador");
  const campoBuscar = document.querySelector("#buscar-jugador");
  const listaResultados = document.querySelector("#resultados-jugadores");
  const plantillaResultado = document.querySelector("#plantilla-resultado-jugador");
  const textoSinResultados = document.querySelector("#resultados-vacio");
  const errorAnadir = document.querySelector("#error-anadir-miembro");
  const exitoAnadir = document.querySelector("#exito-anadir-miembro");

  function limpiarResultados() {
    listaResultados.querySelectorAll("li").forEach((fila) => fila.remove());
  }

  // Cada vez que se abre el modal empieza limpio.
  function limpiarBusqueda() {
    campoBuscar.value = "";
    limpiarResultados();
    textoSinResultados.hidden = true;
    errorAnadir.hidden = true;
    exitoAnadir.hidden = true;
  }

  function crearResultado(jugador) {
    const fila = plantillaResultado.content.firstElementChild.cloneNode(true);
    const boton = fila.querySelector("button");

    pintarAvatar(fila.querySelector(".miembro-avatar"), { nick: jugador.nick, foto: jugador.foto || "" });
    fila.querySelector(".miembro-nombre").textContent = jugador.nick;

    if (jugador.invitado) {
      boton.textContent = "Invitado";
      boton.disabled = true;
      return fila;
    }

    boton.addEventListener("click", async () => {
      errorAnadir.hidden = true;
      exitoAnadir.hidden = true;
      boton.disabled = true;

      const resultado = await llamarApi(`/equipos/${idEquipo}/invitaciones`, {
        metodo: "POST",
        datos: { usuario_id: jugador.usuario_id },
      });

      if (resultado.ok) {
        boton.textContent = "Invitado";
        exitoAnadir.textContent = `Invitación enviada a ${jugador.nick}.`;
        exitoAnadir.hidden = false;
      } else {
        boton.disabled = false;
        errorAnadir.textContent = resultado.mensaje;
        errorAnadir.hidden = false;
      }
    });

    return fila;
  }

  formularioBuscar.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    errorAnadir.hidden = true;
    exitoAnadir.hidden = true;

    const texto = campoBuscar.value.trim();
    if (texto.length < 2) {
      errorAnadir.textContent = "Escribe al menos 2 letras del nombre de usuario.";
      errorAnadir.hidden = false;
      return;
    }

    const resultado = await llamarApi(`/equipos/${idEquipo}/buscar-jugadores?q=${encodeURIComponent(texto)}`);
    limpiarResultados();

    if (!resultado.ok) {
      textoSinResultados.hidden = true;
      errorAnadir.textContent = resultado.mensaje;
      errorAnadir.hidden = false;
      return;
    }

    resultado.jugadores.forEach((jugador) => listaResultados.append(crearResultado(jugador)));
    textoSinResultados.hidden = resultado.jugadores.length > 0;
  });

  botonAnadir.addEventListener("click", limpiarBusqueda);

  // ----- Inicio -----

  // Si inicia o cierra sesión (por ejemplo, en otra pestaña), se recarga para recalcular quién es quién.
  document.addEventListener("sesion-cambiada", () => {
    if (obtenerToken() !== tokenAlCargar) window.location.reload();
  });

  // Se esconde todo hasta que lleguen los datos, para no mostrar una cabecera vacía.
  cabecera.hidden = true;
  contenido.hidden = true;
  cargarEquipo();
});