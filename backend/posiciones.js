// ArenaGG - posiciones.js
// Cálculo puro de la tabla de posiciones. No consulta ni modifica la base de datos.

function calcularPosiciones(participantes, partidos) {
  const tabla = new Map(
    participantes.map((participante) => [
      Number(participante.inscripcion_id),
      {
        inscripcion_id: participante.inscripcion_id,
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

  for (const partido of partidos) {
    if (!partido.jugado) continue;

    const a = tabla.get(Number(partido.inscripcion_a));
    const b = tabla.get(Number(partido.inscripcion_b));
    if (!a || !b) continue; // ignora resultados de participantes retirados o inexistentes

    const puntajeA = Number(partido.puntaje_a);
    const puntajeB = Number(partido.puntaje_b);

    a.pj++;
    b.pj++;
    a.gf += puntajeA;
    a.gc += puntajeB;
    b.gf += puntajeB;
    b.gc += puntajeA;

    if (puntajeA > puntajeB) {
      a.g++;
      a.pts += 3;
      b.p++;
    } else if (puntajeA < puntajeB) {
      b.g++;
      b.pts += 3;
      a.p++;
    } else {
      a.e++;
      b.e++;
      a.pts++;
      b.pts++;
    }
  }

  // Desempates: puntos, diferencia de goles, goles a favor y nombre.
  return [...tabla.values()].sort(
    (a, b) =>
      b.pts - a.pts ||
      (b.gf - b.gc) - (a.gf - a.gc) ||
      b.gf - a.gf ||
      a.nombre.localeCompare(b.nombre, "es")
  );
}

module.exports = { calcularPosiciones };
