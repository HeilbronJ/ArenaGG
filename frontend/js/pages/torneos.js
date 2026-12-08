// ArenaGG - torneos.js
// Página de torneos (frontend/pages/torneos.html).
// Usa datos de ejemplo. Cuando exista el backend, solo cambia obtenerTorneos()
// para pedir la lista con fetch; todo lo demás se queda igual.

// Los datos vienen del backend (GET /api/juegos y GET /api/torneos).
let juegos = [];
let torneos = [];

// Todo el código de la página espera a que el HTML esté cargado.
document.addEventListener("DOMContentLoaded", () => {
  // ----- Elementos del HTML que vamos a usar -----
  const selectorCategoria = document.querySelector("#filtro-categoria");
  const selectorJuego = document.querySelector("#filtro-juego");
  const selectorEstado = document.querySelector("#filtro-estado");
  const selectorModo = document.querySelector("#filtro-modo");
  const botonLimpiar = document.querySelector("#limpiar-filtros");
  const lista = document.querySelector("#lista-torneos");
  const plantilla = document.querySelector("#plantilla-torneo");
  const contador = document.querySelector("#contador-torneos");
  const mensajeVacio = document.querySelector("#torneos-vacio");
  const saludo = document.querySelector("#saludo-usuario");
  const seccionSolicitud = document.querySelector("#solicitud-organizador");
  const formularioSolicitud = document.querySelector("#formulario-solicitud-organizador");
  const nombreSolicitud = document.querySelector("#solicitud-nick");
  const mensajeSolicitud = document.querySelector("#solicitud-mensaje");
  const errorSolicitud = document.querySelector("#error-solicitud-organizador");
  const confirmacionSolicitud = document.querySelector("#confirmacion-solicitud-organizador");

  // Los cuatro selectores juntos, para repetir acciones sin copiar código.
  const selectores = [selectorCategoria, selectorJuego, selectorEstado, selectorModo];

  // Texto que se muestra para cada estado.
  const textosEstado = {
    abierto: "Abierto",
    lleno: "Lleno",
    "en-curso": "En curso",
    finalizado: "Finalizado",
  };

  // Pide los juegos y los torneos al backend.
  async function cargarDatos() {
    const [respuestaJuegos, respuestaTorneos] = await Promise.all([
      fetch(`${URL_API}/juegos`),
      fetch(`${URL_API}/torneos`),
    ]);

    if (!respuestaJuegos.ok || !respuestaTorneos.ok) {
      throw new Error("El servidor respondió con un error.");
    }

    juegos = await respuestaJuegos.json();
    torneos = await respuestaTorneos.json();
  }

  // Busca un juego por su id (cada torneo guarda solo el juego_id).
  function buscarJuego(id) {
    return juegos.find((juego) => juego.id === id);
  }

  // El modo viene de la modalidad del torneo.
  function modoDelTorneo(torneo) {
    return torneo.modalidad === "equipos" ? "equipo" : "individual";
  }

  // "Lleno" no se guarda en la base de datos: se calcula con inscritos y cupo.
  function estadoVisible(torneo) {
    if (torneo.estado === "abierto" && torneo.equipos_inscritos >= torneo.cupo_equipos) {
      return "lleno";
    }
    return torneo.estado === "en_curso" ? "en-curso" : torneo.estado;
  }

  function formatearFecha(texto) {
    return new Date(`${texto}T00:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
  }

  // Agrega una opción a un selector (la usan el de juegos y el de categorías).
  function agregarOpcion(selector, valor, texto) {
    const opcion = document.createElement("option");
    opcion.value = valor;
    opcion.textContent = texto;
    selector.appendChild(opcion);
  }

  // Copia la plantilla del HTML y la llena con los datos de un torneo.
  function crearTarjeta(torneo) {
    const juego = buscarJuego(torneo.juego_id);
    const estado = estadoVisible(torneo);
    const unidad = torneo.tamano_equipo === 1 ? "jugadores" : "equipos";
    const libres = torneo.cupo_equipos - torneo.equipos_inscritos;
    const tarjeta = plantilla.content.cloneNode(true);

    const imagen = tarjeta.querySelector(".torneo-imagen");
    imagen.src = `../img/${juego.imagen}`;
    imagen.alt = `Portada de ${juego.nombre}`;

    const insignia = tarjeta.querySelector(".torneo-estado");
    insignia.textContent = textosEstado[estado];
    insignia.classList.add(`estado-${estado}`);

    const prefijoFecha = estado === "abierto" || estado === "lleno" ? "Inicia" : "Inició";

    tarjeta.querySelector(".torneo-juego").textContent = juego.nombre;
    tarjeta.querySelector(".torneo-nombre").textContent = torneo.nombre;
    tarjeta.querySelector(".torneo-fecha").textContent = `${prefijoFecha} el ${formatearFecha(torneo.inicia_en)}`;
    tarjeta.querySelector(".torneo-formato").textContent =
      torneo.tamano_equipo === 1 ? "1 contra 1" : `Equipos de ${torneo.tamano_equipo}`;
    tarjeta.querySelector(".torneo-cupo-texto").textContent =
      `${torneo.equipos_inscritos} de ${torneo.cupo_equipos} ${unidad}`;
    tarjeta.querySelector(".torneo-cupo-libres").textContent =
      estado === "abierto" ? `${libres} ${libres === 1 ? "cupo libre" : "cupos libres"}` : "Sin cupos";

    const barra = tarjeta.querySelector(".torneo-barra");
    barra.max = torneo.cupo_equipos;
    barra.value = torneo.equipos_inscritos;

    const enlace = tarjeta.querySelector(".torneo-enlace");
    enlace.href = `torneo_detalle.html?id=${torneo.id}`;
    if (estado !== "abierto") {
      enlace.classList.replace("boton-principal", "boton-secundario");
    }

    return tarjeta;
  }

  // Borra las tarjetas actuales y dibuja las de la lista que recibe.
  function pintarTorneos(filtrados) {
    const total = filtrados.length;
    lista.replaceChildren(...filtrados.map(crearTarjeta));
    if (contador) {
      contador.textContent = `${total} ${total === 1 ? "torneo" : "torneos"}`;
    }
    mensajeVacio.hidden = total > 0;
  }

  // Lee los cuatro filtros y deja solo los torneos que cumplen todos.
  function aplicarFiltros() {
    const categoriaElegida = selectorCategoria.value;
    const juegoElegido = selectorJuego.value;
    const estadoElegido = selectorEstado.value;
    const modoElegido = selectorModo.value;

    const filtrados = torneos
      .filter((torneo) => juegoElegido === "todos" || String(torneo.juego_id) === juegoElegido)
      .filter((torneo) => estadoElegido === "todos" || estadoVisible(torneo) === estadoElegido)
      .filter((torneo) => categoriaElegida === "todos" || buscarJuego(torneo.juego_id).categoria === categoriaElegida)
      .filter((torneo) => modoElegido === "todos" || modoDelTorneo(torneo) === modoElegido)
      .sort((a, b) => a.inicia_en.localeCompare(b.inicia_en));

    pintarTorneos(filtrados);
  }

  function actualizarSaludo() {
    const usuario = obtenerUsuario();
    saludo.textContent = usuario ? `Hola, ${usuario.nick}. Bienvenido a` : "Navega y conoce nuestros";

    // La invitación solo se muestra a usuarios autenticados con rol de jugador.
    const puedeSolicitar = Boolean(usuario && usuario.rol === "jugador");
    seccionSolicitud.hidden = !puedeSolicitar;
    if (puedeSolicitar) nombreSolicitud.value = usuario.nick;
  }

  // En esta versión sin backend, la solicitud se conserva en localStorage para pruebas.
  formularioSolicitud.addEventListener("submit", (evento) => {
    evento.preventDefault();
    errorSolicitud.hidden = true;

    const usuario = obtenerUsuario();
    if (!usuario || usuario.rol !== "jugador") {
      errorSolicitud.textContent = "Debes iniciar sesión con una cuenta de jugador para enviar esta solicitud.";
      errorSolicitud.hidden = false;
      return;
    }

    const mensaje = mensajeSolicitud.value.trim();
    if (!mensaje) {
      errorSolicitud.textContent = "Escribe un mensaje para explicar tu solicitud.";
      errorSolicitud.hidden = false;
      mensajeSolicitud.focus();
      return;
    }

let solicitudes = [];

try {
  const guardadas = JSON.parse(localStorage.getItem("solicitudesOrganizador"));
  solicitudes = Array.isArray(guardadas) ? guardadas : [];

  const yaTieneSolicitud = solicitudes.some(
    (solicitud) =>
      solicitud.correo === usuario.correo &&
      solicitud.estado === "pendiente"
  );

  if (yaTieneSolicitud) {
    errorSolicitud.textContent = "Ya tienes una solicitud pendiente. Espera a que sea revisada.";
    errorSolicitud.hidden = false;
    return;
  }

  solicitudes.push({
    nick: usuario.nick,
    correo: usuario.correo,
    mensaje,
    fecha: new Date().toISOString(),
    estado: "pendiente",
  });

  localStorage.setItem("solicitudesOrganizador", JSON.stringify(solicitudes));
} catch {
  errorSolicitud.textContent = "No se pudo guardar la solicitud. Inténtalo nuevamente.";
  errorSolicitud.hidden = false;
  return;
}

    formularioSolicitud.hidden = true;
    confirmacionSolicitud.hidden = false;
  });

  // Al cerrar el modal, dejar el formulario listo para una próxima solicitud.
  document.querySelectorAll('#modal-solicitud-organizador [data-modal-close]').forEach((boton) => {
    boton.addEventListener("click", () => {
      window.setTimeout(() => {
        formularioSolicitud.reset();
        formularioSolicitud.hidden = false;
        confirmacionSolicitud.hidden = true;
        errorSolicitud.hidden = true;
        const usuario = obtenerUsuario();
        nombreSolicitud.value = usuario && usuario.rol === "jugador" ? usuario.nick : "";
      }, 0);
    });
  });

  // ----- Preparar la página -----

  // Cada vez que cambia cualquier filtro, se vuelven a filtrar los torneos.
  selectores.forEach((selector) => {
    selector.addEventListener("change", aplicarFiltros);
  });

  // "Limpiar filtros" deja los cuatro selectores en "todos".
  botonLimpiar.addEventListener("click", () => {
    selectores.forEach((selector) => {
      selector.value = "todos";
    });
    aplicarFiltros();
  });

  document.addEventListener("sesion-cambiada", actualizarSaludo);

  // Pide los datos al backend y, cuando llegan, llena los selectores y dibuja las tarjetas.
  async function iniciar() {
    try {
      await cargarDatos();
    } catch {
      mensajeVacio.querySelector("p").textContent = "No se pudieron cargar los torneos. Intenta de nuevo más tarde.";
      mensajeVacio.hidden = false;
      return;
    }

    juegos.forEach((juego) => {
      agregarOpcion(selectorJuego, String(juego.id), juego.nombre);
    });

    const categorias = [...new Set(juegos.map((juego) => juego.categoria))];
    categorias.forEach((categoria) => {
      agregarOpcion(selectorCategoria, categoria, categoria);
    });

    // Si viene de la portada con ?juego=valorant, el filtro arranca en ese juego.
    const juegoPedido = new URLSearchParams(window.location.search).get("juego");
    const juegoInicial = juegos.find((juego) => juego.clave === juegoPedido);
    if (juegoInicial) {
      selectorJuego.value = String(juegoInicial.id);
    }

    aplicarFiltros();
  }

  actualizarSaludo();
  iniciar();
});