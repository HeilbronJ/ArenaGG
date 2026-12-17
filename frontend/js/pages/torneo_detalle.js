// ArenaGG - torneo.js
// Página de detalle de un torneo (frontend/pages/torneo.html?id=3).
// Pide todo a GET /api/torneos/:id y pinta la información, la inscripción, los participantes,
// el calendario, las posiciones y las indicaciones. Lo que ve cada persona depende de "yo"
// (si tiene sesión, si es jugador, si está inscrita, si es la organizadora...).

document.addEventListener("DOMContentLoaded", () => {
  const idTorneo = new URLSearchParams(window.location.search).get("id");
  const tokenAlCargar = obtenerToken();

  // ----- Elementos de la página -----
  const cabecera = document.querySelector("#detalle-cabecera");
  const contenido = document.querySelector("#detalle-torneo");
  const noEncontrado = document.querySelector("#torneo-no-encontrado");
  const imagenJuego = document.querySelector("#detalle-imagen");
  const insignia = document.querySelector("#detalle-estado");
  const barraCupo = document.querySelector("#cupo-barra");

  // Inscripción
  const estadoInscripcion = document.querySelector("#inscripcion-estado");
  const mensajeInscripcion = document.querySelector("#mensaje-inscripcion");
  const bloqueSinSesion = document.querySelector("#inscripcion-sin-sesion");
  const bloqueNoJugador = document.querySelector("#inscripcion-no-jugador");
  const bloqueIndividual = document.querySelector("#inscripcion-individual");
  const bloqueEquipos = document.querySelector("#inscripcion-equipos");
  const bloqueActiva = document.querySelector("#inscripcion-activa");
  const botonInscribirme = document.querySelector("#boton-inscribirme");
  const botonRetirar = document.querySelector("#boton-retirar");
  const textoEquipos = document.querySelector("#inscripcion-equipos-texto");
  const textoActiva = document.querySelector("#inscripcion-activa-texto");
  const listaElegibles = document.querySelector("#lista-equipos-elegibles");
  const plantillaElegible = document.querySelector("#plantilla-equipo-elegible");
  const sinEquipos = document.querySelector("#inscripcion-sin-equipos");

  // Participantes
  const listaParticipantes = document.querySelector("#lista-participantes");
  const plantillaParticipante = document.querySelector("#plantilla-participante");
  const participantesVacio = document.querySelector("#participantes-vacio");

  // Calendario
  const selectorEquipo = document.querySelector("#filtro-equipo");
  const filtroCalendario = document.querySelector("#calendario-filtro");
  const calendario = document.querySelector("#lista-calendario");
  const calendarioVacio = document.querySelector("#calendario-vacio");
  const plantillaPartido = document.querySelector("#plantilla-partido");
  const editorResultado = document.querySelector("#resultado-editor");
  const formularioResultado = document.querySelector("#formulario-resultado");
  const selectorPartido = document.querySelector("#resultado-partido");
  const campoResultadoA = document.querySelector("#resultado-a");
  const campoResultadoB = document.querySelector("#resultado-b");
  const mensajeResultado = document.querySelector("#mensaje-resultado");

  // Posiciones
  const tablaPosiciones = document.querySelector("#tabla-posiciones");
  const cuerpoPosiciones = document.querySelector("#cuerpo-posiciones");
  const leyendaPosiciones = document.querySelector("#posiciones-leyenda");
  const posicionesVacio = document.querySelector("#posiciones-vacio");
  const plantillaPosicion = document.querySelector("#plantilla-posicion");

  // Indicaciones
  const pestanaIndicaciones = document.querySelector('[data-pestana="indicaciones"]');
  const vistaIndicaciones = document.querySelector("#indicaciones-vista");
  const indicacionesVacio = document.querySelector("#indicaciones-vacio");
  const editorIndicaciones = document.querySelector("#indicaciones-editor");
  const formularioIndicaciones = document.querySelector("#formulario-indicaciones");
  const campoSala = document.querySelector("#indicaciones-sala");
  const campoTexto = document.querySelector("#indicaciones-texto");
  const mensajeIndicaciones = document.querySelector("#mensaje-indicaciones");

  let datos = null; // última respuesta del backend
  let pestanasListas = false;
  let enProceso = false; // evita que un doble clic mande dos peticiones

  // ----- Utilidades -----

  const textosEstado = {
    abierto: "Abierto",
    lleno: "Lleno",
    "en-curso": "En curso",
    finalizado: "Finalizado",
  };

  const fechaLarga = { day: "numeric", month: "long", year: "numeric" };
  const fechaMedia = { day: "numeric", month: "long" };
  const fechaCorta = { weekday: "short", day: "numeric", month: "short" };

  // El backend manda fechas como "2026-12-20 18:30:00".
  function conHora(texto) {
    return new Date(texto.replace(" ", "T"));
  }

  function soloDia(texto) {
    return new Date(`${texto.slice(0, 10)}T00:00:00`);
  }

  function formatearFecha(texto, opciones) {
    return soloDia(texto).toLocaleDateString("es-CO", opciones);
  }

  // Escribe un texto en todos los elementos con data-campo="nombre".
  function rellenar(campos) {
    Object.entries(campos).forEach(([nombre, texto]) => {
      document.querySelectorAll(`[data-campo="${nombre}"]`).forEach((elemento) => {
        elemento.textContent = texto;
      });
    });
  }

  function mostrarMensaje(elemento, texto, esError) {
    elemento.textContent = texto;
    elemento.classList.toggle("mensaje-error", esError);
    elemento.classList.toggle("mensaje-exito", !esError);
    elemento.hidden = false;
  }

  // Agrega un evento solo si el elemento existe, para que una pieza que falte no frene a las demás.
  function escuchar(elemento, evento, funcion) {
    if (elemento) elemento.addEventListener(evento, funcion);
  }

  // El estado que se ve: un torneo abierto sin cupos se muestra como "lleno".
  function estadoVisible(torneo) {
    if (torneo.estado === "abierto" && torneo.lleno) return "lleno";
    return torneo.estado.replace("_", "-");
  }

  function puedeInscribirse(torneo) {
    return torneo.estado === "abierto" && torneo.inscripcion_fase === "abierta" && !torneo.lleno;
  }

  function textoInscripcion(torneo) {
    if (torneo.estado === "finalizado") return "Este torneo ya terminó. Las inscripciones están cerradas.";
    if (torneo.estado === "en_curso") return "El torneo ya empezó. Las inscripciones están cerradas.";
    if (torneo.inscripcion_fase === "proxima") {
      return `Las inscripciones abren el ${formatearFecha(torneo.inscripcion_inicio, fechaMedia)}.`;
    }
    if (torneo.inscripcion_fase === "cerrada") {
      return `Las inscripciones cerraron el ${formatearFecha(torneo.inscripcion_fin, fechaMedia)}.`;
    }
    if (torneo.lleno) return "El cupo está lleno. Las inscripciones están cerradas.";
    return `Las inscripciones están abiertas hasta el ${formatearFecha(torneo.inscripcion_fin, fechaMedia)}.`;
  }

  function mostrarNoEncontrado(texto) {
    cabecera.hidden = true;
    contenido.hidden = true;
    noEncontrado.querySelector(".panel-texto").textContent = texto;
    noEncontrado.hidden = false;
    document.title = "ArenaGG | Torneo no encontrado";
  }

  // ----- Cabecera e información -----

  function pintarCabecera(torneo) {
    const estado = estadoVisible(torneo);
    document.title = `ArenaGG | ${torneo.nombre}`;

    // La imagen del juego llena el banner. Si no carga, queda el fondo por defecto.
    imagenJuego.src = `../img/${torneo.imagen}`;
    imagenJuego.addEventListener("error", () => imagenJuego.remove(), { once: true });

    insignia.className = `insignia estado-${estado}`;
    rellenar({
      titulo: torneo.nombre,
      juego: torneo.juego,
      estado: textosEstado[estado],
      organizador: torneo.organizador,
    });
    insignia.textContent = textosEstado[estado];
  }

  function pintarInformacion(torneo) {
    const esIndividual = torneo.modalidad === "individual";
    const unidad = esIndividual ? "jugadores" : "equipos";
    const libres = Math.max(torneo.cupo - torneo.inscritos, 0);

    let fin = "Por definir";
    let duracion = "Por definir";
    if (torneo.fecha_fin) {
      fin = formatearFecha(torneo.fecha_fin, fechaLarga);
      const dias = Math.round((soloDia(torneo.fecha_fin) - soloDia(torneo.fecha_inicio)) / 86400000) + 1;
      duracion = `${dias} ${dias === 1 ? "día" : "días"}`;
    }

    rellenar({
      descripcion: torneo.descripcion || "El organizador todavía no escribió una descripción.",
      formato: esIndividual ? "1 contra 1" : `Equipos de ${torneo.tamano_equipo}`,
      inicio: formatearFecha(torneo.fecha_inicio, fechaLarga),
      fin,
      duracion,
      inscripciones: `Del ${formatearFecha(torneo.inscripcion_inicio, fechaMedia)} al ${formatearFecha(torneo.inscripcion_fin, fechaMedia)}`,
      "estado-inscripcion": textoInscripcion(torneo),
      cupo: `${torneo.inscritos} de ${torneo.cupo} ${unidad}`,
      "cupo-libres": puedeInscribirse(torneo) ? `${libres} ${libres === 1 ? "cupo libre" : "cupos libres"}` : "Sin cupos",
      "resumen-participantes": `${torneo.inscritos} de ${torneo.cupo} ${unidad} inscritos.`,
    });

    barraCupo.max = torneo.cupo;
    barraCupo.value = torneo.inscritos;
  }

  // ----- Inscripción -----

  function crearEquipoElegible(equipo) {
    const fila = plantillaElegible.content.firstElementChild.cloneNode(true);
    const boton = fila.querySelector("button");
    const necesarios = datos.torneo.tamano_equipo;

    pintarAvatar(fila.querySelector(".miembro-avatar"), { nick: equipo.nombre, foto: equipo.logo || "" });

    const nombre = fila.querySelector(".miembro-nombre");
    nombre.textContent = equipo.nombre;
    nombre.title = equipo.nombre;

    fila.querySelector(".miembro-rango").textContent =
      `${equipo.miembros} ${equipo.miembros === 1 ? "miembro" : "miembros"} (mínimo ${necesarios})`;

    if (equipo.inscrito) {
      boton.textContent = "Inscrito";
      boton.disabled = true;
    } else if (!equipo.cumple_tamano) {
      boton.textContent = "Faltan miembros";
      boton.disabled = true;
    } else {
      boton.addEventListener("click", () => inscribir({ equipo_id: equipo.id }));
    }

    return fila;
  }

  // Muestra solo el bloque que corresponde a la situación de quien mira.
  function pintarInscripcion() {
    const { torneo, yo } = datos;

    estadoInscripcion.textContent = textoInscripcion(torneo);
    [bloqueSinSesion, bloqueNoJugador, bloqueIndividual, bloqueEquipos, bloqueActiva].forEach((bloque) => {
      bloque.hidden = true;
    });

    // Ya está inscrito (él o su equipo): puede retirarse mientras el torneo no empiece.
    if (yo.inscripcion) {
      textoActiva.textContent = yo.inscripcion.equipo
        ? `Tu equipo ${yo.inscripcion.equipo} está inscrito en este torneo.`
        : "Estás inscrito en este torneo.";
      botonRetirar.hidden = !yo.inscripcion.puede_retirar;
      bloqueActiva.hidden = false;
      return;
    }

    // Si ya no se puede inscribir nadie, basta con el estado de arriba.
    if (!puedeInscribirse(torneo)) return;

    if (!yo.sesion) {
      bloqueSinSesion.hidden = false;
      return;
    }
    if (!yo.es_jugador) {
      bloqueNoJugador.hidden = false;
      return;
    }

    if (torneo.modalidad === "individual") {
      bloqueIndividual.hidden = false;
      return;
    }

    // Por equipos: el líder elige cuál de sus equipos inscribir.
    bloqueEquipos.hidden = false;
    listaElegibles.querySelectorAll("li").forEach((fila) => fila.remove());
    yo.equipos_elegibles.forEach((equipo) => listaElegibles.append(crearEquipoElegible(equipo)));

    const hayEquipos = yo.equipos_elegibles.length > 0;
    sinEquipos.hidden = hayEquipos;
    textoEquipos.textContent = hayEquipos
      ? `Elige con cuál de tus equipos quieres participar. Cada equipo necesita al menos ${torneo.tamano_equipo} miembros.`
      : "Solo el líder de un equipo puede inscribirlo, y todavía no lideras ninguno.";
  }

  async function inscribir(cuerpo) {
    if (enProceso) return;
    enProceso = true;
    mensajeInscripcion.hidden = true;

    const resultado = await llamarApi(`/torneos/${idTorneo}/inscripciones`, { metodo: "POST", datos: cuerpo });
    enProceso = false;

    if (!resultado.ok) {
      mostrarMensaje(mensajeInscripcion, resultado.mensaje, true);
      return;
    }

    await cargarTorneo();
    mostrarMensaje(mensajeInscripcion, "Quedaste inscrito en el torneo.", false);
  }

  async function retirar() {
    if (enProceso || !datos.yo.inscripcion) return;
    if (!window.confirm("¿Seguro que quieres retirar la inscripción?")) return;

    enProceso = true;
    mensajeInscripcion.hidden = true;

    const resultado = await llamarApi(`/inscripciones/${datos.yo.inscripcion.id}`, { metodo: "DELETE" });
    enProceso = false;

    if (!resultado.ok) {
      mostrarMensaje(mensajeInscripcion, resultado.mensaje, true);
      return;
    }

    await cargarTorneo();
    mostrarMensaje(mensajeInscripcion, "La inscripción fue retirada.", false);
  }

  escuchar(botonInscribirme, "click", () => inscribir({}));
  escuchar(botonRetirar, "click", retirar);

  // ----- Participantes -----

  function pintarParticipantes() {
    const { torneo, participantes, yo } = datos;
    const esIndividual = torneo.modalidad === "individual";

    listaParticipantes.querySelectorAll(".miembro-tarjeta").forEach((tarjeta) => tarjeta.remove());

    participantes.forEach((participante) => {
      const tarjeta = plantillaParticipante.content.firstElementChild.cloneNode(true);
      const esMio = Boolean(yo.inscripcion) && yo.inscripcion.id === participante.inscripcion_id;

      pintarAvatar(tarjeta.querySelector(".miembro-avatar"), { nick: participante.nombre, foto: participante.imagen || "" });

      const nombre = tarjeta.querySelector(".miembro-nombre");
      nombre.textContent = participante.nombre;
      nombre.title = participante.nombre;

      const rango = tarjeta.querySelector(".miembro-rango");
      if (esMio) {
        rango.textContent = esIndividual ? "Tú" : "Tu equipo";
        rango.classList.add("miembro-rango-lider");
      } else {
        rango.textContent = esIndividual ? "Jugador" : "Equipo";
      }

      listaParticipantes.append(tarjeta);
    });

    participantesVacio.hidden = participantes.length > 0;
  }

  // ----- Calendario -----

  // Dibuja los partidos agrupados por ronda, solo los del participante elegido.
  function pintarCalendario() {
    const { participantes, partidos, yo } = datos;
    const elegido = selectorEquipo.value;

    const visibles = partidos.filter(
      (partido) => elegido === "todos" || partido.nombre_a === elegido || partido.nombre_b === elegido
    );
    const rondas = [...new Set(visibles.map((partido) => partido.ronda || "Partidos"))];

    calendario.replaceChildren(
      ...rondas.map((ronda) => {
        const bloque = document.createElement("section");
        bloque.className = "jornada";

        const titulo = document.createElement("h3");
        titulo.className = "jornada-titulo";
        titulo.textContent = ronda;

        const lista = document.createElement("ul");
        lista.className = "lista-partidos";

        visibles
          .filter((partido) => (partido.ronda || "Partidos") === ronda)
          .forEach((partido) => {
            const fila = plantillaPartido.content.cloneNode(true);
            const cuando = conHora(partido.fecha_hora);
            const propio = Boolean(yo.inscripcion) && [partido.inscripcion_a, partido.inscripcion_b].includes(yo.inscripcion.id);

            fila.querySelector(".partido").classList.toggle("partido-propio", propio);
            fila.querySelector(".partido-fecha").textContent =
              `${cuando.toLocaleDateString("es-CO", fechaCorta)} · ${cuando.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })}`;
            fila.querySelector(".partido-local").textContent = partido.nombre_a;
            fila.querySelector(".partido-visitante").textContent = partido.nombre_b;
            fila.querySelector(".partido-marcador").textContent = partido.jugado
              ? `${partido.puntaje_a} - ${partido.puntaje_b}`
              : "vs";
            lista.appendChild(fila);
          });

        bloque.append(titulo, lista);
        return bloque;
      })
    );

    calendarioVacio.hidden = partidos.length > 0;
    filtroCalendario.hidden = partidos.length === 0;
    pintarEditorResultado();
  }

  // Solo el organizador del torneo puede registrar o corregir marcadores.
  function pintarEditorResultado() {
    if (!editorResultado) return;
    editorResultado.hidden =
      !datos.yo.es_organizador ||
      datos.partidos.length === 0 ||
      datos.torneo.estado === "cancelado";

    if (editorResultado.hidden) return;

    const anterior = selectorPartido.value;
    selectorPartido.replaceChildren(
      ...datos.partidos.map((partido) => new Option(
        `${partido.ronda} · ${partido.nombre_a} vs ${partido.nombre_b}`,
        String(partido.id)
      ))
    );
    if (datos.partidos.some((partido) => String(partido.id) === anterior)) {
      selectorPartido.value = anterior;
    }
    cargarMarcadorSeleccionado();
  }

  function cargarMarcadorSeleccionado() {
    const partido = datos.partidos.find((fila) => String(fila.id) === selectorPartido.value);
    if (!partido) return;
    campoResultadoA.value = partido.jugado ? partido.puntaje_a : "";
    campoResultadoB.value = partido.jugado ? partido.puntaje_b : "";
  }

  escuchar(selectorPartido, "change", cargarMarcadorSeleccionado);

  escuchar(formularioResultado, "submit", async (evento) => {
    evento.preventDefault();
    mensajeResultado.hidden = true;

    const partidoId = selectorPartido.value;
    const puntajeA = Number(campoResultadoA.value);
    const puntajeB = Number(campoResultadoB.value);
    if (
      !Number.isInteger(puntajeA) || puntajeA < 0 || puntajeA > 65535 ||
      !Number.isInteger(puntajeB) || puntajeB < 0 || puntajeB > 65535
    ) {
      mostrarMensaje(mensajeResultado, "Ingresa dos marcadores enteros válidos.", true);
      return;
    }

    const boton = formularioResultado.querySelector('button[type="submit"]');
    boton.disabled = true;
    const resultado = await llamarApi(
      `/organizador/torneos/${idTorneo}/partidos/${partidoId}/resultado`,
      { metodo: "PUT", datos: { puntaje_a: puntajeA, puntaje_b: puntajeB } }
    );
    boton.disabled = false;

    if (!resultado.ok) {
      mostrarMensaje(mensajeResultado, resultado.mensaje || "No se pudo guardar el resultado.", true);
      return;
    }

    await cargarTorneo();
    mostrarMensaje(mensajeResultado, resultado.mensaje || "Resultado guardado.", false);
  });

  // Llena el selector del calendario con los participantes y conserva lo que estaba elegido.
  function pintarFiltroCalendario() {
    const anterior = selectorEquipo.value;
    selectorEquipo.replaceChildren(new Option("Todos los participantes", "todos"));
    datos.participantes.forEach((participante) => {
      selectorEquipo.append(new Option(participante.nombre, participante.nombre));
    });
    selectorEquipo.value = [...selectorEquipo.options].some((opcion) => opcion.value === anterior) ? anterior : "todos";
  }

  escuchar(selectorEquipo, "change", pintarCalendario);

  // ----- Posiciones (el backend las calcula con los partidos jugados) -----

  function pintarPosiciones() {
    const { posiciones, partidos, yo } = datos;
    const hayResultados = partidos.some((partido) => partido.jugado);

    cuerpoPosiciones.replaceChildren();

    if (hayResultados) {
      posiciones.forEach((fila, indice) => {
        const copia = plantillaPosicion.content.cloneNode(true);
        const diferencia = fila.gf - fila.gc;
        const valores = [
          indice + 1,
          fila.nombre,
          fila.pj,
          fila.g,
          fila.e,
          fila.p,
          diferencia > 0 ? `+${diferencia}` : diferencia,
          fila.pts,
        ];

        copia.querySelectorAll("td, th").forEach((celda, posicion) => {
          celda.textContent = valores[posicion];
        });
        copia.querySelector(".fila-posicion").classList.toggle(
          "fila-propia",
          Boolean(yo.inscripcion) && fila.inscripcion_id === yo.inscripcion.id
        );
        cuerpoPosiciones.appendChild(copia);
      });
    }

    tablaPosiciones.hidden = !hayResultados;
    leyendaPosiciones.hidden = !hayResultados;
    posicionesVacio.hidden = hayResultados;
  }

  // ----- Indicaciones (solo inscritos, organizador y administrador; lo decide el backend) -----

  function pintarIndicaciones() {
    const { torneo, yo } = datos;

    pestanaIndicaciones.hidden = !yo.ve_indicaciones;
    if (!yo.ve_indicaciones) return;

    const indicacion = torneo.indicaciones;
    vistaIndicaciones.hidden = !indicacion;
    indicacionesVacio.hidden = Boolean(indicacion);

    if (indicacion) {
      const actualizado = indicacion.actualizado_en
        ? `Actualizado el ${conHora(indicacion.actualizado_en).toLocaleString("es-CO", {
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
          })}`
        : "";

      rellenar({
        "indicaciones-sala": indicacion.sala || "Sin código",
        "indicaciones-texto": indicacion.texto || "El organizador no escribió más indicaciones.",
        "indicaciones-fecha": actualizado,
      });
    }

    // Solo el organizador del torneo puede publicarlas.
    editorIndicaciones.hidden = !yo.es_organizador;
    if (yo.es_organizador) {
      campoSala.value = indicacion ? indicacion.sala || "" : "";
      campoTexto.value = indicacion ? indicacion.texto || "" : "";
    }
  }

  escuchar(formularioIndicaciones, "submit", async (evento) => {
    evento.preventDefault();
    mensajeIndicaciones.hidden = true;

    const sala = campoSala.value.trim();
    const texto = campoTexto.value.trim();
    if (!sala && !texto) {
      mostrarMensaje(mensajeIndicaciones, "Escribe el código de sala o alguna indicación.", true);
      return;
    }

    const resultado = await llamarApi(`/torneos/${idTorneo}/indicaciones`, {
      metodo: "PUT",
      datos: { sala, texto },
    });
    if (!resultado.ok) {
      mostrarMensaje(mensajeIndicaciones, resultado.mensaje, true);
      return;
    }

    await cargarTorneo();
    mostrarMensaje(mensajeIndicaciones, "Indicaciones publicadas. Ya las ven los inscritos.", false);
  });

  // ----- Cargar el torneo -----

  async function cargarTorneo() {
    if (!/^\d+$/.test(idTorneo || "")) {
      mostrarNoEncontrado("Falta indicar qué torneo quieres ver.");
      return;
    }

    const resultado = await llamarApi(`/torneos/${idTorneo}`);
    if (!resultado.ok) {
      mostrarNoEncontrado(resultado.mensaje);
      return;
    }

    datos = resultado;
    noEncontrado.hidden = true;
    cabecera.hidden = false;
    contenido.hidden = false;

    pintarCabecera(resultado.torneo);
    pintarInformacion(resultado.torneo);
    pintarInscripcion();
    pintarParticipantes();
    pintarFiltroCalendario();
    pintarCalendario();
    pintarPosiciones();
    pintarIndicaciones();

    // Las pestañas se inician una sola vez, cuando ya se sabe cuáles puede ver esta persona.
    if (!pestanasListas) {
      iniciarPestanas();
      pestanasListas = true;
    }
  }

  // Si inicia o cierra sesión (por ejemplo, en otra pestaña), se recarga para recalcular quién es quién.
  document.addEventListener("sesion-cambiada", () => {
    if (obtenerToken() !== tokenAlCargar) window.location.reload();
  });

  // Se esconde todo hasta que lleguen los datos, para no mostrar una cabecera vacía.
  cabecera.hidden = true;
  contenido.hidden = true;
  cargarTorneo();
});