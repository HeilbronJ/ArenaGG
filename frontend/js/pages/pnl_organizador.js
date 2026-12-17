// Panel de organizador ArenaGG: consultas y cambios guardados en MySQL.
// Fases de un torneo: borrador, cancelado, abierto, en_curso y finalizado.
(() => {
  'use strict';

  const URL_INICIO = '../../index.html';
  const $ = (id) => document.getElementById(id);

  const tabs = [...document.querySelectorAll('[data-admin-tab]')];
  const panels = [...document.querySelectorAll('[data-admin-panel]')];
  const mensaje = $('mensaje-admin');

  // Formulario de crear y editar
  const formulario = $('formulario-torneo');
  const campoNombre = $('torneo-nombre');
  const campoJuego = $('torneo-juego');
  const campoModalidad = $('torneo-modalidad');
  const campoCupo = $('torneo-cupo');
  const campoPorEquipo = $('torneo-por-equipo');
  const contenedorPorEquipo = $('campo-por-equipo');
  const campoInscripcionInicio = $('torneo-inscripcion-inicio');
  const campoInscripcionFin = $('torneo-inscripcion-fin');
  const campoInicio = $('torneo-inicio');
  const campoFin = $('torneo-fin');
  const campoDescripcion = $('torneo-descripcion');
  const avisoFormulario = $('aviso-formulario');
  const mensajeFormulario = $('mensaje-formulario');
  const botonGuardar = $('boton-guardar');

  // Indicaciones
  const selectorIndicaciones = $('indicaciones-torneo');
  const formularioIndicaciones = $('formulario-indicaciones');
  const campoSala = $('indicaciones-sala');
  const campoTexto = $('indicaciones-texto');
  const mensajeIndicaciones = $('mensaje-indicaciones');

  const etiquetasFase = {
    borrador: 'Borrador',
    cancelado: 'Cancelado',
    abierto: 'Abierto',
    en_curso: 'En curso',
    finalizado: 'Finalizado',
  };

  let torneos = []; // los torneos del organizador
  let juegos = []; // el catálogo de juegos
  let editando = null; // el torneo que se está editando (null si se está creando uno)

  // ----- Utilidades -----

  const numero = (valor) => new Intl.NumberFormat('es-CO').format(Number(valor || 0));

  // El backend manda las fechas como "2026-12-20 18:30:00".
  const conHora = (texto) => new Date(String(texto).replace(' ', 'T'));
  const fecha = (valor) => (valor ? conHora(valor).toLocaleDateString('es-CO') : '—');

  // De "2026-12-20 18:30:00" al valor de un <input type="datetime-local">, y de vuelta.
  const aInput = (valor) => (valor ? String(valor).replace(' ', 'T').slice(0, 16) : '');
  const deInput = (valor) => (valor ? `${valor.replace('T', ' ')}:00` : null);

  function mostrarMensaje(texto, error = false, elemento = mensaje) {
    elemento.hidden = !texto;
    elemento.textContent = texto || '';
    elemento.classList.toggle('mensaje-error', error);
  }

  function estaPublicado(torneo) {
    return ['abierto', 'en_curso', 'finalizado'].includes(torneo.fase);
  }

  function estaCerrado(torneo) {
    return ['cancelado', 'finalizado'].includes(torneo.fase);
  }

  // ----- Pestañas (misma lógica del panel admin) -----

  function activar(tab) {
    tabs.forEach((boton) => {
      const activa = boton === tab;
      boton.classList.toggle('activa', activa);
      boton.setAttribute('aria-selected', String(activa));
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.adminPanel !== tab.dataset.adminTab;
    });
  }

  function abrirPestana(nombre) {
    activar(tabs.find((boton) => boton.dataset.adminTab === nombre));
  }

  tabs.forEach((boton) => boton.addEventListener('click', () => activar(boton)));

  // ----- Resumen -----

  function pintarResumen(resumen) {
    const valores = {
      'stat-torneos': resumen.torneos,
      'stat-borradores': resumen.borradores,
      'stat-publicados': resumen.publicados,
      'stat-inscritos': resumen.inscritos,
    };
    Object.entries(valores).forEach(([id, valor]) => {
      $(id).textContent = numero(valor);
    });
  }

  // ----- Mis torneos -----

  function filaVacia(cuerpo, columnas, texto) {
    const fila = document.createElement('tr');
    fila.className = 'admin-fila-vacia';
    const celda = document.createElement('td');
    celda.colSpan = columnas;
    celda.textContent = texto;
    fila.append(celda);
    cuerpo.replaceChildren(fila);
  }

  // Los torneos que pasan la búsqueda y el filtro de estado.
  function torneosVisibles() {
    const texto = $('buscar-torneos').value.trim().toLocaleLowerCase('es');
    const fase = $('filtro-estado-torneos').value;

    return torneos.filter((torneo) => {
      const coincideTexto = !texto || `${torneo.nombre} ${torneo.juego}`.toLocaleLowerCase('es').includes(texto);
      const coincideFase = !fase || torneo.fase === fase;
      return coincideTexto && coincideFase;
    });
  }

  function crearFila(torneo) {
    const fila = $('plantilla-fila-torneo').content.firstElementChild.cloneNode(true);
    const publicado = estaPublicado(torneo);
    const cerrado = estaCerrado(torneo);

    fila.querySelector('[data-torneo-nombre]').textContent = torneo.nombre;
    fila.querySelector('[data-torneo-juego]').textContent = torneo.juego;
    fila.querySelector('[data-torneo-modalidad]').textContent =
      torneo.modalidad === 'individual' ? 'Individual' : `Equipos de ${torneo.jugadores_por_equipo}`;
    fila.querySelector('[data-torneo-inscripcion]').textContent =
      `${fecha(torneo.inscripcion_inicio)} - ${fecha(torneo.inscripcion_fin)}`;
    fila.querySelector('[data-torneo-inicio]').textContent = fecha(torneo.fecha_inicio);
    fila.querySelector('[data-torneo-cupos]').textContent = `${numero(torneo.inscritos)} / ${numero(torneo.cupo)}`;

    // El estado usa la etiqueta del panel; los activos y los apagados cambian de color.
    const etiqueta = fila.querySelector('[data-torneo-estado]');
    etiqueta.textContent = torneo.fase === 'abierto' && torneo.lleno ? 'Lleno' : etiquetasFase[torneo.fase];
    if (['abierto', 'en_curso'].includes(torneo.fase)) etiqueta.classList.add('etiqueta-activa');
    if (cerrado) etiqueta.classList.add('etiqueta-apagada');

    // Solo los torneos publicados tienen página pública.
    const ver = fila.querySelector('[data-torneo-ver]');
    ver.href = `torneo_detalle.html?id=${torneo.id}`;
    ver.hidden = !publicado;

    const editar = fila.querySelector('[data-torneo-editar]');
    editar.hidden = cerrado;
    editar.addEventListener('click', () => prepararFormulario(torneo));

    const publicar = fila.querySelector('[data-torneo-publicar]');
    publicar.hidden = torneo.fase !== 'borrador';
    publicar.addEventListener('click', () => publicarTorneo(torneo));

    const cancelar = fila.querySelector('[data-torneo-cancelar]');
    cancelar.hidden = cerrado;
    cancelar.addEventListener('click', () => cancelarTorneo(torneo));

    return fila;
  }

  function pintarTorneos() {
    const cuerpo = $('tabla-torneos');
    const visibles = torneosVisibles();

    if (!visibles.length) {
      filaVacia(
        cuerpo,
        8,
        torneos.length
          ? 'Ningún torneo coincide con los filtros.'
          : 'Todavía no has creado ningún torneo. Usa la pestaña Crear torneo.'
      );
      return;
    }

    cuerpo.replaceChildren(...visibles.map(crearFila));
  }

  $('buscar-torneos').addEventListener('input', pintarTorneos);
  $('filtro-estado-torneos').addEventListener('change', pintarTorneos);

  async function publicarTorneo(torneo) {
    const seguro = confirm(
      `¿Publicar "${torneo.nombre}"?\nDesde ese momento todos podrán verlo y las inscripciones seguirán las fechas que definiste.`
    );
    if (!seguro) return;

    const resultado = await llamarApi(`/organizador/torneos/${torneo.id}/publicar`, { metodo: 'POST' });
    if (!resultado.ok) {
      mostrarMensaje(resultado.mensaje || 'No se pudo publicar el torneo.', true);
      return;
    }

    await cargarPanel();
    mostrarMensaje(`"${torneo.nombre}" ya está publicado.`);
  }

  async function cancelarTorneo(torneo) {
    const aviso =
      torneo.inscritos > 0
        ? `¿Cancelar "${torneo.nombre}"?\nSe avisará a los ${torneo.inscritos} inscritos y el torneo dejará de verse.`
        : `¿Cancelar "${torneo.nombre}"?\nEl torneo dejará de verse.`;
    if (!confirm(aviso)) return;

    const resultado = await llamarApi(`/organizador/torneos/${torneo.id}/cancelar`, { metodo: 'POST' });
    if (!resultado.ok) {
      mostrarMensaje(resultado.mensaje || 'No se pudo cancelar el torneo.', true);
      return;
    }

    await cargarPanel();
    mostrarMensaje(`"${torneo.nombre}" fue cancelado.`);
  }

  // ----- Crear y editar (un solo formulario) -----

  // La primera jornada comienza exactamente 24 horas después del cierre de inscripciones.
  // Se calcula aquí para evitar que el organizador tenga que introducir ambas fechas a mano.
  function sincronizarFechaInicio() {
    if (!campoInscripcionFin.value) {
      campoInicio.value = "";
      return;
    }

    const [fecha, hora] = campoInscripcionFin.value.split("T");
    if (!fecha || !hora) return;

    const [anio, mes, dia] = fecha.split("-").map(Number);
    const [horas, minutos] = hora.split(":").map(Number);
    const inicio = new Date(anio, mes - 1, dia, horas, minutos);
    inicio.setHours(inicio.getHours() + 24);

    const dos = (valor) => String(valor).padStart(2, "0");
    campoInicio.value =
      `${inicio.getFullYear()}-${dos(inicio.getMonth() + 1)}-${dos(inicio.getDate())}T` +
      `${dos(inicio.getHours())}:${dos(inicio.getMinutes())}`;
  }

  campoInscripcionFin.addEventListener("input", sincronizarFechaInicio);
  campoInscripcionFin.addEventListener("change", sincronizarFechaInicio);

  function alternarCampoPorEquipo() {
    contenedorPorEquipo.hidden = campoModalidad.value !== 'equipos';
  }

  campoModalidad.addEventListener('change', alternarCampoPorEquipo);

  // Lo que ya no se puede cambiar según el estado del torneo. El backend lo vuelve a comprobar.
  function aplicarRestricciones(torneo) {
    const campos = [
      campoNombre, campoJuego, campoModalidad, campoCupo, campoPorEquipo,
      campoInscripcionInicio, campoInscripcionFin, campoInicio, campoFin, campoDescripcion,
    ];
    campos.forEach((campo) => {
      campo.disabled = false;
    });
    campoCupo.min = '2';
    campoCupo.max = '16';
    avisoFormulario.hidden = true;

    if (!torneo) return;

    const iniciado = torneo.fase !== 'borrador' && conHora(torneo.fecha_inicio) <= new Date();
    campoCupo.min = String(Math.max(2, torneo.inscritos));

    if (iniciado) {
      campos.forEach((campo) => {
        campo.disabled = campo !== campoDescripcion && campo !== campoFin;
      });
      avisoFormulario.textContent = 'El torneo ya empezó: solo puedes cambiar la descripción y la fecha de fin.';
      avisoFormulario.hidden = false;
    } else if (torneo.inscritos > 0) {
      [campoJuego, campoModalidad, campoPorEquipo].forEach((campo) => {
        campo.disabled = true;
      });
      avisoFormulario.textContent =
        `Ya hay ${torneo.inscritos} inscritos: no se puede cambiar el juego, la modalidad ni el tamaño del equipo, ` +
        'y el cupo no puede ser menor que los inscritos.';
      avisoFormulario.hidden = false;
    }
  }

  // Deja el formulario listo para crear (torneo = null) o para editar un torneo.
  function prepararFormulario(torneo = null) {
    editando = torneo;
    formulario.reset();
    mostrarMensaje('', false, mensajeFormulario);

    $('formulario-kicker').textContent = torneo ? 'EDITAR TORNEO' : 'NUEVO TORNEO';
    $('formulario-titulo').textContent = torneo ? 'Editar torneo' : 'Crear torneo';
    $('formulario-descripcion').textContent = torneo
      ? 'Cambia los datos del torneo y guarda. Los cambios no crean un torneo nuevo.'
      : 'Los torneos nuevos se guardan como borrador. Podrás publicarlos desde Mis torneos.';
    $('tab-formulario').textContent = torneo ? 'Editar torneo' : 'Crear torneo';
    botonGuardar.textContent = torneo ? 'Guardar cambios' : 'Guardar borrador';

    if (torneo) {
      campoNombre.value = torneo.nombre;
      campoJuego.value = String(torneo.juego_id);
      campoModalidad.value = torneo.modalidad;
      campoCupo.value = String(torneo.cupo);
      campoPorEquipo.value = torneo.jugadores_por_equipo ? String(torneo.jugadores_por_equipo) : '';
      campoInscripcionInicio.value = aInput(torneo.inscripcion_inicio);
      campoInscripcionFin.value = aInput(torneo.inscripcion_fin);
      campoInicio.value = aInput(torneo.fecha_inicio);
      campoFin.value = aInput(torneo.fecha_fin);
      campoDescripcion.value = torneo.descripcion || '';
      abrirPestana('formulario');
    }

    aplicarRestricciones(torneo);
    alternarCampoPorEquipo();
  }

  function leerFormulario() {
    const esEquipos = campoModalidad.value === 'equipos';
    return {
      nombre: campoNombre.value.trim(),
      descripcion: campoDescripcion.value.trim(),
      juego_id: Number(campoJuego.value),
      modalidad: campoModalidad.value,
      cupo: Number(campoCupo.value),
      jugadores_por_equipo: esEquipos ? Number(campoPorEquipo.value) : null,
      inscripcion_inicio: deInput(campoInscripcionInicio.value),
      inscripcion_fin: deInput(campoInscripcionFin.value),
      fecha_inicio: deInput(campoInicio.value),
      fecha_fin: deInput(campoFin.value),
    };
  }

  // Revisa lo básico antes de enviar. El backend repite estas comprobaciones.
  function validar(datos) {
    if (datos.nombre.length < 3) return 'El nombre del torneo debe tener al menos 3 caracteres.';
    if (!datos.juego_id) return 'Elige el juego del torneo.';
    if (!Number.isInteger(datos.cupo) || datos.cupo < Number(campoCupo.min) || datos.cupo > 16) {
      return 'El cupo debe ser un número entre 2 y 16 participantes.';
    }
    if (datos.modalidad === 'equipos' && (!Number.isInteger(datos.jugadores_por_equipo) || datos.jugadores_por_equipo < 2)) {
      return 'Indica cuántos jugadores tiene cada equipo (2 o más).';
    }
    if (!datos.inscripcion_inicio || !datos.inscripcion_fin || !datos.fecha_inicio) {
      return 'Completa las fechas de inscripción y la fecha de inicio.';
    }
    if (datos.inscripcion_inicio >= datos.inscripcion_fin) return 'Las inscripciones deben cerrar después de abrir.';
    const primerPartido = new Date(datos.inscripcion_fin.replace(' ', 'T'));
    primerPartido.setHours(primerPartido.getHours() + 24);
    const fechaPrimerPartido = [
      primerPartido.getFullYear(),
      String(primerPartido.getMonth() + 1).padStart(2, '0'),
      String(primerPartido.getDate()).padStart(2, '0'),
    ].join('-') + ' ' + [
      String(primerPartido.getHours()).padStart(2, '0'),
      String(primerPartido.getMinutes()).padStart(2, '0'),
      '00',
    ].join(':');
    if (datos.fecha_inicio !== fechaPrimerPartido) {
      return 'La fecha de inicio debe ser exactamente 24 horas después del cierre de inscripciones.';
    }
    if (datos.fecha_fin && datos.fecha_fin <= datos.fecha_inicio) return 'El torneo debe terminar después de empezar.';
    return '';
  }

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    mostrarMensaje('', false, mensajeFormulario);

    const datos = leerFormulario();
    const problema = validar(datos);
    if (problema) {
      mostrarMensaje(problema, true, mensajeFormulario);
      return;
    }

    const eraNuevo = !editando;
    botonGuardar.disabled = true;

    const resultado = await llamarApi(
      eraNuevo ? '/organizador/torneos' : `/organizador/torneos/${editando.id}`,
      { metodo: eraNuevo ? 'POST' : 'PUT', datos }
    );

    botonGuardar.disabled = false;

    if (!resultado.ok) {
      mostrarMensaje(resultado.mensaje || 'No se pudo guardar el torneo.', true, mensajeFormulario);
      return;
    }

    await cargarPanel();
    prepararFormulario(null);
    abrirPestana('torneos');
    mostrarMensaje(eraNuevo ? 'Torneo creado como borrador. Publícalo cuando esté listo.' : 'Cambios guardados.');
  });

  // Cancelar vuelve a Mis torneos y deja el formulario listo para crear.
  $('boton-cancelar-edicion').addEventListener('click', () => {
    prepararFormulario(null);
    abrirPestana('torneos');
  });

  // ----- Indicaciones de cada torneo -----

  function torneoDeIndicaciones() {
    return torneos.find((torneo) => String(torneo.id) === selectorIndicaciones.value) || null;
  }

  function pintarIndicaciones() {
    const torneo = torneoDeIndicaciones();
    campoSala.value = torneo && torneo.indicaciones ? torneo.indicaciones.sala || '' : '';
    campoTexto.value = torneo && torneo.indicaciones ? torneo.indicaciones.texto || '' : '';
    mostrarMensaje('', false, mensajeIndicaciones);
  }

  // Solo los torneos publicados pueden tener indicaciones.
  function pintarSelectorIndicaciones() {
    const publicados = torneos.filter(estaPublicado);
    const anterior = selectorIndicaciones.value;

    selectorIndicaciones.replaceChildren(...publicados.map((torneo) => new Option(torneo.nombre, String(torneo.id))));

    const hayPublicados = publicados.length > 0;
    selectorIndicaciones.closest('.admin-filtros').hidden = !hayPublicados;
    formularioIndicaciones.hidden = !hayPublicados;
    $('indicaciones-vacio').hidden = hayPublicados;

    if (hayPublicados) {
      if (publicados.some((torneo) => String(torneo.id) === anterior)) selectorIndicaciones.value = anterior;
      pintarIndicaciones();
    }
  }

  selectorIndicaciones.addEventListener('change', pintarIndicaciones);

  formularioIndicaciones.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    mostrarMensaje('', false, mensajeIndicaciones);

    const torneo = torneoDeIndicaciones();
    if (!torneo) return;

    const sala = campoSala.value.trim();
    const texto = campoTexto.value.trim();
    if (!sala && !texto) {
      mostrarMensaje('Escribe el código de sala o alguna indicación.', true, mensajeIndicaciones);
      return;
    }

    const resultado = await llamarApi(`/torneos/${torneo.id}/indicaciones`, {
      metodo: 'PUT',
      datos: { sala, texto },
    });

    if (!resultado.ok) {
      mostrarMensaje(resultado.mensaje || 'No se pudieron publicar las indicaciones.', true, mensajeIndicaciones);
      return;
    }

    torneo.indicaciones = { sala, texto };
    mostrarMensaje(`Indicaciones de "${torneo.nombre}" publicadas. Ya las ven sus inscritos.`, false, mensajeIndicaciones);
  });

  // ----- Cargar todo desde el servidor -----

  function llenarJuegos() {
    campoJuego.replaceChildren(...juegos.map((juego) => new Option(juego.nombre, String(juego.id))));
  }

  async function cargarPanel() {
    mostrarMensaje('Cargando información del servidor...');

    const [resumen, lista, catalogo] = await Promise.all([
      llamarApi('/organizador/resumen'),
      llamarApi('/organizador/torneos'),
      llamarApi('/juegos'),
    ]);

    const error = [resumen, lista].find((respuesta) => !respuesta.ok);
    if (error) {
      mostrarMensaje(error.mensaje || 'No se pudo cargar la información del panel.', true);
      filaVacia($('tabla-torneos'), 8, 'No se pudieron cargar tus torneos.');
      return;
    }

    torneos = lista.torneos || [];

    // El catálogo es una lista; se llena el selector solo si cambió el número de juegos.
    if (Array.isArray(catalogo) && catalogo.length !== juegos.length) {
      juegos = catalogo;
      const elegido = campoJuego.value;
      llenarJuegos();
      if (elegido) campoJuego.value = elegido;
    }

    pintarResumen(resumen.resumen);
    pintarTorneos();
    pintarSelectorIndicaciones();
    mostrarMensaje('Información actualizada desde la base de datos.');
  }

  // ----- Inicio: solo organizadores con sesión -----

  document.addEventListener('DOMContentLoaded', async () => {
    // Se pregunta primero al servidor, por si el rol cambió (por ejemplo, al aprobar la solicitud).
    await sincronizarUsuario();
    const usuario = obtenerUsuario();

    if (!usuario) {
      location.href = `${URL_INICIO}?abrir=login`;
      return;
    }
    if (usuario.rol !== 'organizador') {
      location.href = URL_INICIO;
      return;
    }

    document.addEventListener('sesion-cambiada', () => {
      if (!obtenerUsuario()) location.href = URL_INICIO;
    });

    prepararFormulario(null);
    await cargarPanel();
  });
})();