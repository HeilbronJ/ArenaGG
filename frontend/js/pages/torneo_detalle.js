// ArenaGG - torneo_detalle.js
// Página de detalle de un torneo.
// Los datos se obtienen desde el backend y la base de datos.

(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", iniciarDetalleTorneo);

  // =========================================================
  // INICIO DE LA PÁGINA
  // =========================================================

  async function iniciarDetalleTorneo() {
    const idPedido = Number(
      new URLSearchParams(window.location.search).get("id")
    );

    const cabecera = document.querySelector("#detalle-cabecera");
    const contenido = document.querySelector("#detalle-torneo");
    const noEncontrado = document.querySelector("#torneo-no-encontrado");

    function mostrarNoEncontrado() {
      if (cabecera) cabecera.hidden = true;
      if (contenido) contenido.hidden = true;
      if (noEncontrado) noEncontrado.hidden = false;

      document.title = "ArenaGG | Torneo no encontrado";
    }

    if (
      !Number.isInteger(idPedido) ||
      idPedido <= 0 ||
      !cabecera ||
      !contenido ||
      !noEncontrado
    ) {
      mostrarNoEncontrado();
      return;
    }

    // =======================================================
    // CONSULTAR TORNEO EN EL BACKEND
    // =======================================================

    let datos;

    try {
      const respuesta = await fetch(
        `http://localhost:3000/api/torneos/${idPedido}`
      );

      datos = await respuesta.json();

      if (!respuesta.ok || !datos.ok || !datos.torneo) {
        throw new Error(
          datos.mensaje || "No se encontró el torneo."
        );
      }
    } catch (error) {
      console.error("Error al cargar el torneo:", error);
      mostrarNoEncontrado();
      return;
    }

    // =======================================================
    // DATOS OBTENIDOS DE LA BASE DE DATOS
    // =======================================================

    const torneo = datos.torneo;

    const juego = {
      ...datos.juego,
      tamano_equipo: Number(
        datos.torneo.tamano_equipo ??
        datos.torneo.jugadores_por_equipo ??
        1
      ),
    };

    const participantes = Array.isArray(datos.participantes)
      ? datos.participantes
      : [];

    // Normalizar los partidos que devuelve el backend.
    const partidos = Array.isArray(datos.partidos)
      ? datos.partidos.map((partido) => {
          const fechaHora =
            partido.fecha_hora ||
            partido.fecha ||
            null;

          let fecha = partido.fecha || "";
          let hora = partido.hora || "";

          if (fechaHora) {
            const separador = String(fechaHora).split(" ");

            fecha = separador[0] || fecha;

            if (separador[1]) {
              hora = separador[1].substring(0, 5);
            }
          }

          const puntajeLocal =
            partido.goles_local ??
            partido.puntaje_a ??
            partido.puntaje_local ??
            null;

          const puntajeVisitante =
            partido.goles_visitante ??
            partido.puntaje_b ??
            partido.puntaje_visitante ??
            null;

          return {
            id: partido.id,
            jornada:
              partido.jornada ??
              partido.ronda ??
              "Sin jornada",
            fecha,
            hora,
            local:
              partido.local ??
              partido.equipo_local ??
              partido.inscripcion_a_nombre ??
              "",
            visitante:
              partido.visitante ??
              partido.equipo_visitante ??
              partido.inscripcion_b_nombre ??
              "",
            goles_local:
              puntajeLocal === null
                ? null
                : Number(puntajeLocal),
            goles_visitante:
              puntajeVisitante === null
                ? null
                : Number(puntajeVisitante),
          };
        })
      : [];

    // =======================================================
    // CALCULAR ESTADO DEL TORNEO
    // =======================================================

    function obtenerEstado(torneo) {
      if (torneo.estado === "finalizado") {
        return "finalizado";
      }

      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);

      const fechaInicio = torneo.inicia_en
        ? new Date(`${torneo.inicia_en}T00:00:00`)
        : null;

      const fechaFin = torneo.termina_en
        ? new Date(`${torneo.termina_en}T23:59:59`)
        : null;

      if (fechaFin && fechaFin < hoy) {
        return "finalizado";
      }

      if (fechaInicio && fechaInicio <= hoy) {
        return "en-curso";
      }

      if (
        Number(torneo.equipos_inscritos) >=
        Number(torneo.cupo_equipos)
      ) {
        return "lleno";
      }

      return "abierto";
    }

    const estado = obtenerEstado(torneo);

    // =======================================================
    // USUARIO ACTUAL
    // =======================================================

    let usuario = null;

    if (typeof obtenerUsuario === "function") {
      try {
        usuario = obtenerUsuario();
      } catch (error) {
        console.error("No se pudo obtener el usuario:", error);
      }
    }

    const nickUsuario = String(usuario?.nick || "");
    const rolUsuario = String(usuario?.rol || "").toLowerCase();

    const esIndividual = juego.tamano_equipo === 1;
    const unidad = esIndividual ? "jugadores" : "equipos";

    const miEquipo = usuario
      ? participantes.find((participante) =>
          (participante.jugadores || []).some(
            (jugador) =>
              String(jugador).toLowerCase() ===
              nickUsuario.toLowerCase()
          )
        )
      : null;

    const textosEstado = {
      abierto: "Abierto",
      lleno: "Lleno",
      "en-curso": "En curso",
      finalizado: "Finalizado",
    };

    // =======================================================
    // FUNCIONES DE AYUDA
    // =======================================================

    function formatearFecha(texto, opciones) {
      if (!texto) return "Sin fecha";

      const fecha = new Date(`${texto}T00:00:00`);

      if (Number.isNaN(fecha.getTime())) {
        return "Sin fecha";
      }

      return fecha.toLocaleDateString("es-CO", opciones);
    }

    const fechaLarga = {
      day: "numeric",
      month: "long",
      year: "numeric",
    };

    const fechaMedia = {
      day: "numeric",
      month: "long",
    };

    const fechaCorta = {
      weekday: "short",
      day: "numeric",
      month: "short",
    };

    function contarDias(inicio, fin) {
      if (!inicio || !fin) return 0;

      const diferencia =
        new Date(`${fin}T00:00:00`) -
        new Date(`${inicio}T00:00:00`);

      if (Number.isNaN(diferencia)) return 0;

      return Math.round(diferencia / 86400000) + 1;
    }

    function rellenar(campos) {
      Object.entries(campos).forEach(([nombre, texto]) => {
        document
          .querySelectorAll(`[data-campo="${nombre}"]`)
          .forEach((elemento) => {
            elemento.textContent = texto ?? "";
          });
      });
    }

    function textoInscripcion() {
      if (estado === "abierto") {
        return `Abiertas hasta el ${formatearFecha(
          torneo.inscripcion_cierra_en,
          fechaMedia
        )}`;
      }

      if (estado === "lleno") {
        return "Cerradas: el cupo está lleno";
      }

      if (estado === "en-curso") {
        return "Cerradas: el torneo ya empezó";
      }

      return "Cerradas: el torneo terminó";
    }

    // =======================================================
    // CABECERA E INFORMACIÓN
    // =======================================================

    const cupo = Number(torneo.cupo_equipos) || 0;
    const inscritos = Number(torneo.equipos_inscritos) || 0;
    const libres = Math.max(0, cupo - inscritos);

    const dias = contarDias(
      torneo.inicia_en,
      torneo.termina_en
    );

    document.title = `ArenaGG | ${torneo.nombre}`;

    const imagen = document.querySelector("#detalle-imagen");

    if (imagen) {
      imagen.src = juego.imagen || "../img/default-game.jpg";
      imagen.alt = `Imagen de ${juego.nombre || "el juego"}`;
    }

    const insignia = document.querySelector("#detalle-estado");

    if (insignia) {
      insignia.classList.remove(
        "insignia-abierto",
        "insignia-lleno",
        "insignia-en-curso",
        "insignia-finalizado"
      );

      insignia.classList.add(`insignia-${estado}`);
    }

    rellenar({
      titulo: torneo.nombre,
      juego: juego.nombre,
      estado: textosEstado[estado] || estado,
      organizador: torneo.organizador || "Sin organizador",
      descripcion: torneo.descripcion || "Sin descripción disponible.",
      formato: esIndividual
        ? "1 contra 1"
        : `Equipos de ${juego.tamano_equipo}`,
      inicio: formatearFecha(
        torneo.inicia_en,
        fechaLarga
      ),
      fin: formatearFecha(
        torneo.termina_en,
        fechaLarga
      ),
      duracion: dias > 0 ? `${dias} días` : "Sin duración",
      inscripciones: `Del ${formatearFecha(
        torneo.inscripcion_abre_en,
        fechaMedia
      )} al ${formatearFecha(
        torneo.inscripcion_cierra_en,
        fechaMedia
      )}`,
      "estado-inscripcion": textoInscripcion(),
      cupo: `${inscritos} de ${cupo} ${unidad}`,
      "cupo-libres":
        estado === "abierto"
          ? `${libres} ${libres === 1 ? "cupo libre" : "cupos libres"}`
          : "Sin cupos",
      "resumen-equipos": `${inscritos} de ${cupo} ${unidad} inscritos.`,
    });

    const barra = document.querySelector("#cupo-barra");

    if (barra) {
      barra.max = cupo;
      barra.value = inscritos;
    }

    // =======================================================
    // EQUIPOS INSCRITOS
    // =======================================================

    const listaEquipos = document.querySelector(
      "#lista-equipos-inscritos"
    );

    const plantillaEquipo = document.querySelector(
      "#plantilla-equipo"
    );

    if (listaEquipos && plantillaEquipo) {
      listaEquipos.replaceChildren();

      participantes.forEach((participante) => {
        const tarjeta = plantillaEquipo.content.cloneNode(true);

        const nombre = participante.nombre || "Sin nombre";
        const jugadores = Array.isArray(participante.jugadores)
          ? participante.jugadores
          : [];

        tarjeta.querySelector(".equipo-inicial").textContent =
          nombre.charAt(0).toUpperCase();

        tarjeta.querySelector(".equipo-nombre").textContent =
          nombre;

        tarjeta.querySelector(".equipo-jugadores").textContent =
          esIndividual
            ? "Jugador individual"
            : jugadores.length
              ? jugadores.join(", ")
              : "Integrantes pendientes de registrar";

        const etiquetaPropio = tarjeta.querySelector(
          ".equipo-propio"
        );

        if (etiquetaPropio) {
          etiquetaPropio.hidden =
            !miEquipo || participante !== miEquipo;
        }

        listaEquipos.appendChild(tarjeta);
      });
    }

    const equiposVacio = document.querySelector("#equipos-vacio");

    if (equiposVacio) {
      equiposVacio.hidden = participantes.length > 0;
    }

    // =======================================================
    // CALENDARIO
    // =======================================================

    const selectorEquipo = document.querySelector("#filtro-equipo");
    const calendario = document.querySelector("#lista-calendario");

    const plantillaPartido = document.querySelector(
      "#plantilla-partido"
    );

    function pintarCalendario() {
      if (!calendario || !plantillaPartido) return;

      const elegido = selectorEquipo?.value || "todos";

      const visibles = partidos.filter(
        (partido) =>
          elegido === "todos" ||
          partido.local === elegido ||
          partido.visitante === elegido
      );

      const jornadas = [
        ...new Set(
          visibles.map((partido) => partido.jornada)
        ),
      ];

      calendario.replaceChildren();

      jornadas.forEach((numero) => {
        const bloque = document.createElement("section");
        bloque.className = "jornada";

        const titulo = document.createElement("h3");
        titulo.className = "jornada-titulo";

        const numeroTexto = String(numero);

        titulo.textContent = numeroTexto
          .toLowerCase()
          .startsWith("jornada")
          ? numeroTexto
          : `Jornada ${numeroTexto}`;

        const lista = document.createElement("ul");
        lista.className = "lista-partidos";

        visibles
          .filter(
            (partido) => partido.jornada === numero
          )
          .forEach((partido) => {
            const fila = plantillaPartido.content.cloneNode(true);

            const elementoPartido = fila.querySelector(".partido");

            const jugado =
              partido.goles_local !== null &&
              partido.goles_visitante !== null;

            const propio =
              miEquipo &&
              (
                partido.local === miEquipo.nombre ||
                partido.visitante === miEquipo.nombre
              );

            if (elementoPartido) {
              elementoPartido.classList.toggle(
                "partido-propio",
                Boolean(propio)
              );
            }

            fila.querySelector(".partido-fecha").textContent =
              `${formatearFecha(
                partido.fecha,
                fechaCorta
              )} · ${partido.hora || "Hora pendiente"}`;

            fila.querySelector(".partido-local").textContent =
              partido.local || "Por definir";

            fila.querySelector(".partido-visitante").textContent =
              partido.visitante || "Por definir";

            fila.querySelector(".partido-marcador").textContent =
              jugado
                ? `${partido.goles_local} - ${partido.goles_visitante}`
                : "vs";

            lista.appendChild(fila);
          });

        bloque.append(titulo, lista);
        calendario.appendChild(bloque);
      });
    }

    if (selectorEquipo) {
      selectorEquipo.replaceChildren();

      const opcionTodos = document.createElement("option");
      opcionTodos.value = "todos";
      opcionTodos.textContent = "Todos los equipos";

      selectorEquipo.appendChild(opcionTodos);

      participantes.forEach((participante) => {
        const opcion = document.createElement("option");

        opcion.value = participante.nombre;
        opcion.textContent = participante.nombre;

        selectorEquipo.appendChild(opcion);
      });

      selectorEquipo.addEventListener(
        "change",
        pintarCalendario
      );
    }

    const calendarioVacio = document.querySelector(
      "#calendario-vacio"
    );

    const calendarioFiltro = document.querySelector(
      "#calendario-filtro"
    );

    if (calendarioVacio) {
      calendarioVacio.hidden = partidos.length > 0;
    }

    if (calendarioFiltro) {
      calendarioFiltro.hidden = partidos.length === 0;
    }

    pintarCalendario();

    // =======================================================
    // TABLA DE POSICIONES
    // =======================================================

    function calcularPosiciones() {
      const tabla = new Map(
        participantes.map((participante) => [
          participante.nombre,
          {
            nombre: participante.nombre,
            pj: 0,
            g: 0,
            e: 0,
            p: 0,
            gf: 0,
            gc: 0,
            pts: 0,
          },
        ])
      );

      partidos
        .filter(
          (partido) =>
            partido.goles_local !== null &&
            partido.goles_visitante !== null
        )
        .forEach((partido) => {
          const local = tabla.get(partido.local);
          const visitante = tabla.get(partido.visitante);

          if (!local || !visitante) return;

          local.pj++;
          visitante.pj++;

          local.gf += partido.goles_local;
          local.gc += partido.goles_visitante;

          visitante.gf += partido.goles_visitante;
          visitante.gc += partido.goles_local;

          if (partido.goles_local > partido.goles_visitante) {
            local.g++;
            local.pts += 3;
            visitante.p++;
          } else if (
            partido.goles_local < partido.goles_visitante
          ) {
            visitante.g++;
            visitante.pts += 3;
            local.p++;
          } else {
            local.e++;
            visitante.e++;
            local.pts++;
            visitante.pts++;
          }
        });

      return [...tabla.values()].sort(
        (a, b) =>
          b.pts - a.pts ||
          (b.gf - b.gc) - (a.gf - a.gc) ||
          b.gf - a.gf ||
          a.nombre.localeCompare(b.nombre, "es")
      );
    }

    const cuerpoPosiciones = document.querySelector(
      "#cuerpo-posiciones"
    );

    const plantillaPosicion = document.querySelector(
      "#plantilla-posicion"
    );

    const hayResultados = partidos.some(
      (partido) =>
        partido.goles_local !== null &&
        partido.goles_visitante !== null
    );

    if (cuerpoPosiciones && plantillaPosicion) {
      cuerpoPosiciones.replaceChildren();

      if (hayResultados) {
        calcularPosiciones().forEach((fila, indice) => {
          const copia = plantillaPosicion.content.cloneNode(true);
          const diferencia = fila.gf - fila.gc;

          const valores = [
            indice + 1,
            fila.nombre,
            fila.pj,
            fila.g,
            fila.e,
            fila.p,
            diferencia > 0
              ? `+${diferencia}`
              : diferencia,
            fila.pts,
          ];

          copia.querySelectorAll("td, th").forEach(
            (celda, posicion) => {
              if (posicion < valores.length) {
                celda.textContent = valores[posicion];
              }
            }
          );

          const filaElemento = copia.querySelector(
            ".fila-posicion"
          );

          if (filaElemento) {
            filaElemento.classList.toggle(
              "fila-propia",
              Boolean(
                miEquipo &&
                fila.nombre === miEquipo.nombre
              )
            );
          }

          cuerpoPosiciones.appendChild(copia);
        });
      }
    }

    const tablaPosiciones = document.querySelector(
      "#tabla-posiciones"
    );

    const posicionesLeyenda = document.querySelector(
      "#posiciones-leyenda"
    );

    const posicionesVacio = document.querySelector(
      "#posiciones-vacio"
    );

    if (tablaPosiciones) {
      tablaPosiciones.hidden = !hayResultados;
    }

    if (posicionesLeyenda) {
      posicionesLeyenda.hidden = !hayResultados;
    }

    if (posicionesVacio) {
      posicionesVacio.hidden = hayResultados;
    }

    // =======================================================
    // INDICACIONES DEL ORGANIZADOR
    // =======================================================

    const pestanaIndicaciones = document.querySelector(
      '[data-pestana="indicaciones"]'
    );

    const vistaIndicaciones = document.querySelector(
      "#indicaciones-vista"
    );

    const indicacionesVacio = document.querySelector(
      "#indicaciones-vacio"
    );

    const formulario = document.querySelector(
      "#formulario-indicaciones"
    );

    const campoSala = document.querySelector(
      "#indicaciones-sala"
    );

    const campoTexto = document.querySelector(
      "#indicaciones-texto"
    );

    const mensaje = document.querySelector(
      "#mensaje-indicaciones"
    );

    // Las indicaciones iniciales ahora se leen desde MySQL.
    function leerIndicacion() {
      const texto = String(torneo.indicaciones || "").trim();

      if (!texto) return null;

      const lineas = texto.split("\n");
      const primera = lineas[0] || "";

      const tieneSala = /^Sala:/i.test(primera);

      const sala = tieneSala
        ? primera.replace(/^Sala:\s*/i, "").trim()
        : "";

      const resto = tieneSala
        ? lineas.slice(1).join("\n").trim()
        : texto;

      return {
        sala,
        texto: resto,
        actualizado_en: null,
      };
    }

    function pintarIndicaciones() {
      const indicacion = leerIndicacion();

      if (indicacionesVacio) {
        indicacionesVacio.hidden = Boolean(indicacion);
      }

      if (vistaIndicaciones) {
        vistaIndicaciones.hidden = !indicacion;
      }

      if (!indicacion) return;

      rellenar({
        "indicaciones-sala": indicacion.sala || "Sin código",
        "indicaciones-texto":
          indicacion.texto ||
          "El organizador no escribió más indicaciones.",
        "indicaciones-fecha": "Información de la base de datos",
      });
    }

    function mostrarMensaje(texto, esError) {
      if (!mensaje) return;

      mensaje.textContent = texto;
      mensaje.classList.toggle("mensaje-error", esError);
      mensaje.classList.toggle("mensaje-exito", !esError);
      mensaje.hidden = false;
    }

    const esOrganizador =
      Boolean(usuario) &&
      nickUsuario.toLowerCase() ===
        String(torneo.organizador || "").toLowerCase();

    const esAdmin =
      Boolean(usuario) &&
      ["admin", "administrador"].includes(rolUsuario);

    const puedeVerIndicaciones =
      esOrganizador || esAdmin || Boolean(miEquipo);

    if (pestanaIndicaciones) {
      pestanaIndicaciones.hidden = !puedeVerIndicaciones;
    }

    /*
      La lectura de indicaciones viene de MySQL.
      La edición persistente requiere un endpoint de actualización
      en el backend. Por ahora no se simula una publicación en la BD.
    */

    if (formulario) {
      formulario.hidden = true;
    }

    if (puedeVerIndicaciones) {
      pintarIndicaciones();

      const actual = leerIndicacion();

      if (campoSala) {
        campoSala.value = actual?.sala || "";
      }

      if (campoTexto) {
        campoTexto.value = actual?.texto || "";
      }
    }

    // =======================================================
    // PESTAÑAS
    // =======================================================

    function iniciarPestanas() {
      const pestanas = [
        ...document.querySelectorAll("[data-pestana]"),
      ];

      const paneles = [
        ...document.querySelectorAll("[data-panel]"),
      ];

      if (!pestanas.length || !paneles.length) return;

      function activarPestana(nombre) {
        const boton = pestanas.find(
          (pestana) =>
            pestana.dataset.pestana === nombre
        );

        if (!boton || boton.hidden) return;

        pestanas.forEach((pestana) => {
          const activa =
            pestana.dataset.pestana === nombre;

          pestana.setAttribute(
            "aria-selected",
            String(activa)
          );

          pestana.classList.toggle("activa", activa);
        });

        paneles.forEach((panel) => {
          panel.hidden = panel.dataset.panel !== nombre;
        });
      }

      pestanas.forEach((pestana) => {
        pestana.addEventListener("click", () => {
          activarPestana(pestana.dataset.pestana);
        });
      });

      const primeraVisible = pestanas.find(
        (pestana) => !pestana.hidden
      );

      if (primeraVisible) {
        activarPestana(primeraVisible.dataset.pestana);
      }
    }

    iniciarPestanas();
  }
})();