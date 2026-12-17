const test = require("node:test");
const assert = require("node:assert/strict");
const { calcularPosiciones } = require("../posiciones");

test("calcula victorias, empates, derrotas y puntos", () => {
  const participantes = [
    { inscripcion_id: 1, nombre: "Alpha" },
    { inscripcion_id: 2, nombre: "Bravo" },
    { inscripcion_id: 3, nombre: "Charlie" },
  ];
  const partidos = [
    { inscripcion_a: 1, inscripcion_b: 2, puntaje_a: 2, puntaje_b: 0, jugado: 1 },
    { inscripcion_a: 2, inscripcion_b: 3, puntaje_a: 1, puntaje_b: 1, jugado: 1 },
    { inscripcion_a: 3, inscripcion_b: 1, puntaje_a: 3, puntaje_b: 1, jugado: 1 },
    { inscripcion_a: 1, inscripcion_b: 3, puntaje_a: null, puntaje_b: null, jugado: 0 },
  ];

  const posiciones = calcularPosiciones(participantes, partidos);
  assert.deepEqual(posiciones.map((fila) => fila.nombre), ["Charlie", "Alpha", "Bravo"]);

  const alpha = posiciones.find((fila) => fila.inscripcion_id === 1);
  assert.deepEqual(
    { pj: alpha.pj, g: alpha.g, e: alpha.e, p: alpha.p, gf: alpha.gf, gc: alpha.gc, pts: alpha.pts },
    { pj: 2, g: 1, e: 0, p: 1, gf: 3, gc: 3, pts: 3 }
  );
});

test("resuelve empates de puntos por diferencia y goles a favor", () => {
  const participantes = [
    { inscripcion_id: 1, nombre: "Zulu" },
    { inscripcion_id: 2, nombre: "Alpha" },
    { inscripcion_id: 3, nombre: "Mike" },
  ];
  const partidos = [
    { inscripcion_a: 1, inscripcion_b: 2, puntaje_a: 2, puntaje_b: 1, jugado: 1 },
    { inscripcion_a: 2, inscripcion_b: 3, puntaje_a: 2, puntaje_b: 1, jugado: 1 },
    { inscripcion_a: 3, inscripcion_b: 1, puntaje_a: 1, puntaje_b: 2, jugado: 1 },
  ];

  const posiciones = calcularPosiciones(participantes, partidos);
  assert.deepEqual(posiciones.map((fila) => fila.nombre), ["Zulu", "Alpha", "Mike"]);
});

test("ignora partidos no jugados y resultados de inscripciones inexistentes", () => {
  const participantes = [{ inscripcion_id: 1, nombre: "Alpha" }, { inscripcion_id: 2, nombre: "Bravo" }];
  const partidos = [
    { inscripcion_a: 1, inscripcion_b: 2, puntaje_a: null, puntaje_b: null, jugado: 0 },
    { inscripcion_a: 1, inscripcion_b: 99, puntaje_a: 3, puntaje_b: 0, jugado: 1 },
  ];

  const posiciones = calcularPosiciones(participantes, partidos);
  assert.ok(posiciones.every((fila) => fila.pj === 0 && fila.pts === 0));
});
