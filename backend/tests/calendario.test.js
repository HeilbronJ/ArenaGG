const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const rutaCalendario = require.resolve("../calendario");
const cargarOriginal = Module._load;

// El generador de jornadas es puro; se sustituye la conexión para probarlo sin MySQL.
Module._load = function (request, parent, isMain) {
  if (parent && parent.filename === rutaCalendario && request === "./database/conexion") {
    return {};
  }
  return cargarOriginal.call(this, request, parent, isMain);
};

const { crearJornadas } = require("../calendario");
Module._load = cargarOriginal;

function comprobarCalendario(cantidad) {
  const participantes = Array.from({ length: cantidad }, (_, indice) => indice + 1);
  const jornadas = crearJornadas(participantes);
  const partidos = jornadas.flat();
  const parejas = new Set();

  assert.equal(jornadas.length, cantidad % 2 === 0 ? cantidad - 1 : cantidad);
  assert.equal(partidos.length, (cantidad * (cantidad - 1)) / 2);

  jornadas.forEach((jornada) => {
    const participantesDeLaJornada = new Set();

    jornada.forEach(([a, b]) => {
      assert.notEqual(a, b);
      assert.ok(participantes.includes(a));
      assert.ok(participantes.includes(b));
      assert.ok(!participantesDeLaJornada.has(a), "Un participante no puede jugar dos veces en la misma jornada.");
      assert.ok(!participantesDeLaJornada.has(b), "Un participante no puede jugar dos veces en la misma jornada.");
      participantesDeLaJornada.add(a);
      participantesDeLaJornada.add(b);

      const pareja = [a, b].sort((x, y) => x - y).join("-");
      assert.ok(!parejas.has(pareja), "No se debe repetir un enfrentamiento.");
      parejas.add(pareja);
    });

    assert.ok(jornada.length <= 8, "No puede haber más de ocho partidos por jornada.");
  });

  assert.equal(parejas.size, partidos.length);
}

test("genera todos los enfrentamientos sin repetir para cada cupo permitido", () => {
  for (let cantidad = 2; cantidad <= 16; cantidad++) {
    comprobarCalendario(cantidad);
  }
});

test("con 16 participantes genera 15 jornadas de 8 partidos y 120 enfrentamientos", () => {
  const jornadas = crearJornadas(Array.from({ length: 16 }, (_, indice) => indice + 1));
  assert.equal(jornadas.length, 15);
  assert.ok(jornadas.every((jornada) => jornada.length === 8));
  assert.equal(jornadas.flat().length, 120);
});

test("con cantidad impar deja exactamente un descanso por participante", () => {
  for (const cantidad of [3, 5, 7, 15]) {
    const jornadas = crearJornadas(Array.from({ length: cantidad }, (_, indice) => indice + 1));
    const descansos = new Map(Array.from({ length: cantidad }, (_, indice) => [indice + 1, 0]));

    jornadas.forEach((jornada) => {
      const presentes = new Set(jornada.flat());
      descansos.forEach((total, id) => {
        if (!presentes.has(id)) descansos.set(id, total + 1);
      });
    });

    assert.ok([...descansos.values()].every((total) => total === 1));
  }
});

test("rechaza listas inválidas, duplicadas o fuera del límite", () => {
  assert.throws(() => crearJornadas(null), TypeError);
  assert.throws(() => crearJornadas([1]), RangeError);
  assert.throws(() => crearJornadas(Array.from({ length: 17 }, (_, indice) => indice + 1)), RangeError);
  assert.throws(() => crearJornadas([1, 1, 2]), TypeError);
  assert.throws(() => crearJornadas([1, null, 2]), TypeError);
});
