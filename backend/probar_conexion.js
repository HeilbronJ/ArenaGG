//prueba la conexion dde la bd
const pool = require("./database/conexion");

(async () => {
  try {
    const [filas] = await pool.query("SELECT nombre FROM roles");
    console.log("Conexión correcta. Roles en la BD:", filas);
  } catch (error) {
    console.error("Error de conexión:", error.message);
  } finally {
    await pool.end();
  }
})();