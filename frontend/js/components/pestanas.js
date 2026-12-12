// ArenaGG - pestanas.js
// Secciones (pestañas) de una página. Lo usan perfil.html y equipo.html.
// Cada botón con data-pestana="x" muestra el panel con data-panel="x".
// Las pestañas con el atributo hidden (por ejemplo, las que solo ve el líder) no se pueden abrir.

function iniciarPestanas() {
  const pestanas = document.querySelectorAll("[data-pestana]");
  const paneles = document.querySelectorAll("[data-panel]");
  if (pestanas.length === 0) return;

  function mostrarPestana(nombre) {
    pestanas.forEach((pestana) => {
      const activa = pestana.dataset.pestana === nombre;
      pestana.setAttribute("aria-selected", String(activa));
      pestana.classList.toggle("pestana-activa", activa);
    });
    paneles.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== nombre;
    });
  }

  pestanas.forEach((pestana) => {
    pestana.addEventListener("click", () => {
      mostrarPestana(pestana.dataset.pestana);
      // Deja la sección en la dirección (perfil.html#torneos) para que al recargar no se pierda.
      history.replaceState(null, "", `#${pestana.dataset.pestana}`);
    });
  });

  // Abre la sección que pida la dirección (perfil.html#notificaciones) o la primera que se pueda ver.
  const visibles = Array.from(pestanas).filter((pestana) => !pestana.hidden);
  const pedida = window.location.hash.slice(1);
  const inicial = visibles.find((pestana) => pestana.dataset.pestana === pedida) || visibles[0];
  if (inicial) mostrarPestana(inicial.dataset.pestana);
}