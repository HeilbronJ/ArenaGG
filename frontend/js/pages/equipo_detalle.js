// ArenaGG - equipo.js
// Página de detalle de un equipo (frontend/pages/equipo.html?id=...).
// Pide los datos a GET /api/equipos/:id y pinta la cabecera, los miembros, las estadísticas y los ajustes.
// Lo que ve cada persona depende de si es miembro o líder (atributos data-solo-miembro y data-solo-lider).

document.addEventListener("DOMContentLoaded", () => {
  const idEquipo = new URLSearchParams(window.location.search).get("id");
  const tokenAlCargar = obtenerToken();

  const cabecera = document.querySelector("#equipo-cabecera");
  const contenido = document.querySelector("#equipo-contenido");
  const aviso = document.querySelector("#equipo-no-encontrado");
  const listaMiembros = document.querySelector("#lista-miembros");
  const plantillaMiembro = document.querySelector("#plantilla-miembro");
  const botonAnadir = document.querySelector("#boton-anadir-miembro");
  const campoNuevoLider = document.querySelector("#campo-nuevo-lider");
  const selectorLider = document.querySelector("#config-nuevo-lider");
  const textoSalir = document.querySelector("#texto-salir-equipo");
  const botonSalir = document.querySelector("#config-salir-equipo");
  const mensajeSalir = document.querySelector("#mensaje-salir-equipo");

  let datos = null; // última respuesta del backend

  // ----- Utilidades -----

  function formatearFecha(texto) {
    const fecha = new Date(`${texto}T00:00:00`);
    return fecha.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
  }

  function mostrarMensaje(elemento, texto, esError) {
    elemento.textContent = texto;
    elemento.classList.toggle("mensaje-error", esError);
    elemento.classList.toggle("mensaje-exito", !esError);
    elemento.hidden = false;
  }

  // Si el equipo no existe o no se pudo cargar, se esconde la página y se muestra el aviso.
  function mostrarAviso(texto) {
    cabecera.hidden = true;
    contenido.hidden = true;
    aviso.querySelector(".panel-texto").textContent = texto;
    aviso.hidden = false;
  }

  // ----- Pintar la página -----

  function pintarCabecera(equipo) {
    document.title = `ArenaGG | ${equipo.nombre}`;

    pintarAvatar(cabecera.querySelector(".perfil-avatar"), { nick: equipo.nombre, foto: equipo.logo || "" });
    cabecera.querySelector(".perfil-nombre").textContent = equipo.nombre;

    const total = `${equipo.miembros_total} ${equipo.miembros_total === 1 ? "miembro" : "miembros"}`;
    cabecera.querySelector(".perfil-rol").textContent = `${total} · creado el ${formatearFecha(equipo.creado_en)}`;

    // Banner del equipo: si no tiene, queda el fondo por defecto.
    const anterior = cabecera.querySelector(".perfil-banner-imagen");
    if (anterior) anterior.remove();
    if (equipo.banner) {
      const imagen = document.createElement("img");
      imagen.className = "perfil-banner-imagen";
      imagen.src = equipo.banner;
      imagen.alt = "";
      cabecera.prepend(imagen);
    }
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

    // El botón de añadir miembro siempre queda al PRINCIPIO.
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

  function prepararAjustes(equipo, miembros, yo) {
    // Datos actuales del equipo en la pestaña Configuración.
    const campoNombre = document.querySelector("#config-equipo-nombre");
    if (campoNombre) campoNombre.value = equipo.nombre;

    const logoVista = document.querySelector("#config-equipo-logo-vista");
    if (logoVista) pintarAvatar(logoVista, { nick: equipo.nombre, foto: equipo.logo || "" });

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

  // Si inicia o cierra sesión (por ejemplo, en otra pestaña), se recarga para recalcular quién es quién.
  document.addEventListener("sesion-cambiada", () => {
    if (obtenerToken() !== tokenAlCargar) window.location.reload();
  });

  // Se esconde todo hasta que lleguen los datos, para no mostrar una cabecera vacía.
  cabecera.hidden = true;
  contenido.hidden = true;
  cargarEquipo();
});