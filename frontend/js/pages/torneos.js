// ArenaGG - torneos.js
// Página de torneos (frontend/pages/torneos.html).
// Usa datos de ejemplo. Cuando exista el backend, solo cambia obtenerTorneos()
// para pedir la lista con fetch; todo lo demás se queda igual.

// Mismos campos que la tabla juegos de la base de datos.
const juegos = [
  { id: 1, clave: "valorant", nombre: "Valorant", imagen: "../img/valorant.jpg", tamano_equipo: 5, categoria: "FPS táctico" },
  { id: 2, clave: "counter-strike-2", nombre: "Counter-Strike 2", imagen: "../img/cs.jpg", tamano_equipo: 5, categoria: "FPS táctico" },
  { id: 3, clave: "league-of-legends", nombre: "League of Legends", imagen: "../img/lol.jpg", tamano_equipo: 5, categoria: "MOBA" },
  { id: 4, clave: "rocket-league", nombre: "Rocket League", imagen: "../img/rl.jpg", tamano_equipo: 3, categoria: "Deportes" },
  { id: 5, clave: "clash-royale", nombre: "Clash Royale", imagen: "../img/cr1.jpg", tamano_equipo: 1, categoria: "Estrategia" },
  { id: 6, clave: "fortnite", nombre: "Fortnite", imagen: "../img/fornite.jpg", tamano_equipo: 4, categoria: "Battle royale" },
  { id: 7, clave: "brawlhalla", nombre: "Brawlhalla", imagen: "../img/brawlhalla.jpg", tamano_equipo: 1, categoria: "Lucha" },
];

// Mismos campos que la tabla torneos (equipos_inscritos sale de contar las inscripciones).
const torneos = [
  { id: 1, juego_id: 1, nombre: "Copa Barrio", inicia_en: "2026-11-28", cupo_equipos: 16, equipos_inscritos: 8, estado: "abierto" },
  { id: 2, juego_id: 2, nombre: "Clásico CS2", inicia_en: "2026-12-05", cupo_equipos: 16, equipos_inscritos: 16, estado: "abierto" },
  { id: 3, juego_id: 3, nombre: "Liga Invocadores", inicia_en: "2026-11-10", cupo_equipos: 16, equipos_inscritos: 16, estado: "en_curso" },
  { id: 4, juego_id: 4, nombre: "Copa Trío", inicia_en: "2026-12-12", cupo_equipos: 8, equipos_inscritos: 5, estado: "abierto" },
  { id: 5, juego_id: 5, nombre: "Duelo de Reyes", inicia_en: "2026-11-22", cupo_equipos: 32, equipos_inscritos: 20, estado: "abierto" },
  { id: 6, juego_id: 6, nombre: "Copa Escuadras", inicia_en: "2026-10-31", cupo_equipos: 16, equipos_inscritos: 16, estado: "finalizado" },
  { id: 7, juego_id: 7, nombre: "Arena Brawl", inicia_en: "2026-12-19", cupo_equipos: 16, equipos_inscritos: 3, estado: "abierto" },
  { id: 8, juego_id: 1, nombre: "Noche Táctica", inicia_en: "2026-11-05", cupo_equipos: 8, equipos_inscritos: 8, estado: "en_curso" },
];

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

  // Los cuatro selectores juntos, para repetir acciones sin copiar código.
  const selectores = [selectorCategoria, selectorJuego, selectorEstado, selectorModo];

  // Texto que se muestra para cada estado.
  const textosEstado = {
    abierto: "Abierto",
    lleno: "Lleno",
    "en-curso": "En curso",
    finalizado: "Finalizado",
  };

  // Cambiar solo esta función cuando haya backend.
  function obtenerTorneos() {
    return torneos;
  }

  // Busca un juego por su id (cada torneo guarda solo el juego_id).
  function buscarJuego(id) {
    return juegos.find((juego) => juego.id === id);
  }

  // El modo no se guarda: se deduce del tamaño del equipo (1 jugador = individual).
  function modoDelJuego(juego) {
    return juego.tamano_equipo === 1 ? "individual" : "equipo";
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
    const unidad = juego.tamano_equipo === 1 ? "jugadores" : "equipos";
    const libres = torneo.cupo_equipos - torneo.equipos_inscritos;
    const tarjeta = plantilla.content.cloneNode(true);

    const imagen = tarjeta.querySelector(".torneo-imagen");
    imagen.src = juego.imagen;
    imagen.alt = `Portada de ${juego.nombre}`;

    const insignia = tarjeta.querySelector(".torneo-estado");
    insignia.textContent = textosEstado[estado];
    insignia.classList.add(`estado-${estado}`);

    const prefijoFecha = estado === "abierto" || estado === "lleno" ? "Inicia" : "Inició";

    tarjeta.querySelector(".torneo-juego").textContent = juego.nombre;
    tarjeta.querySelector(".torneo-nombre").textContent = torneo.nombre;
    tarjeta.querySelector(".torneo-fecha").textContent = `${prefijoFecha} el ${formatearFecha(torneo.inicia_en)}`;
    tarjeta.querySelector(".torneo-formato").textContent =
      juego.tamano_equipo === 1 ? "1 contra 1" : `Equipos de ${juego.tamano_equipo}`;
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

    const filtrados = obtenerTorneos()
      .filter((torneo) => juegoElegido === "todos" || String(torneo.juego_id) === juegoElegido)
      .filter((torneo) => estadoElegido === "todos" || estadoVisible(torneo) === estadoElegido)
      .filter((torneo) => categoriaElegida === "todos" || buscarJuego(torneo.juego_id).categoria === categoriaElegida)
      .filter((torneo) => modoElegido === "todos" || modoDelJuego(buscarJuego(torneo.juego_id)) === modoElegido)
      .sort((a, b) => a.inicia_en.localeCompare(b.inicia_en));

    pintarTorneos(filtrados);
  }

  function actualizarSaludo() {
    const usuario = obtenerUsuario();
    saludo.textContent = usuario ? `Hola, ${usuario.nick}. Bienvenido a` : "Navega y conoce nuestros";
  }

  // ----- Preparar la página -----

  // Llenar el selector de juegos con la lista de juegos.
  juegos.forEach((juego) => {
    agregarOpcion(selectorJuego, String(juego.id), juego.nombre);
  });

  // Llenar el selector de categorías sin repetir ninguna (Set quita los repetidos).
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

  actualizarSaludo();
  aplicarFiltros();
});