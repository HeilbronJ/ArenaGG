// mete las cuentas a la bd de fortma rapida
const bcrypt = require("bcryptjs");
const pool = require("./database/conexion");

const cuentasDePrueba = [
  { nick: "Organizador", correo: "organizador@arenagg.com", contrasena: "organizador123", rol: "organizador" },
  { nick: "Admin", correo: "admin@arenagg.com", contrasena: "admin12345", rol: "admin" },
  { nick: "Jugador", correo: "jugador@arenagg.com", contrasena: "jugador12345", rol: "jugador" },
];

(async () => {
  try {
    for (const cuenta of cuentasDePrueba) {
      const [existe] = await pool.query("SELECT id FROM usuarios WHERE correo = ?", [cuenta.correo]);
      if (existe.length > 0) {
        console.log(`Ya existe: ${cuenta.correo}`);
        continue;
      }

      const hash = await bcrypt.hash(cuenta.contrasena, 10);
      await pool.query(
        `INSERT INTO usuarios (nombre_usuario, correo, contrasena_hash, rol_id)
         VALUES (?, ?, ?, (SELECT id FROM roles WHERE nombre = ?))`,
        [cuenta.nick, cuenta.correo, hash, cuenta.rol]
      );
      console.log(`Creada: ${cuenta.correo} (${cuenta.rol})`);
    }
  } catch (error) {
    console.error("Error al sembrar las cuentas:", error.message);
  } finally {
    await pool.end();
  }
})();