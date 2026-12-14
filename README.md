# ArenaGG

ArenaGG es una plataforma web para crear y gestionar torneos de videojuegos, inscripciones, equipos y partidas.

## Requisitos
- Windows 10 o superior.
- Node.js LTS y npm.
- MySQL 8+ o MariaDB 10.5+.

## Preparar la base de datos
1. Inicia MySQL.
2. Abre `backend/database/arenagg.sql` en MySQL Workbench o phpMyAdmin.
3. Ejecuta el script para crear la base de datos `arenagg` y sus tablas.

## Configurar el backend
1. Abre una terminal en la carpeta `backend`.
2. Instala las dependencias con `npm install`.
3. Copia `.env.example` como `.env`.
4. Completa en `.env` los datos de tu conexión MySQL y define un `JWT_SECRET` largo y privado.
5. Inicia el servidor con `node server.js`.
6. Comprueba que aparezca `Servidor ArenaGG escuchando en http://localhost:3000`.

## Abrir la plataforma
Con el backend encendido, abre `http://localhost:3000` en el navegador. No abras solamente el HTML como archivo local, porque las páginas necesitan comunicarse con la API.

## Panel administrativo
Inicia sesión con una cuenta cuyo rol en la tabla `usuarios` sea `admin` y entra a `frontend/pages/pnl_admin.html` desde la navegación correspondiente. Las rutas `/api/admin/*` validan el token y consultan el rol directamente en la base de datos.

El panel permite consultar, filtrar y actualizar usuarios, torneos y equipos. Las desactivaciones son lógicas (`activo = 0`); no se eliminan registros de la base de datos. Las notificaciones/solicitudes de organizador conservan su flujo de aprobación y rechazo.

## Flujo de trabajo Git
- Una rama por historia (`feature/`, `fix/` o `docs/`).
- No subir directamente a `main`: integrar mediante Pull Request.
- Los commits deben describir claramente el cambio.

## Equipo
| Integrante | Rol | Usuario de GitHub |
| --- | --- | --- |
| Joshua Heilbron | Product Owner | HeilbronJ |
| Mario Otero | Scrum Master | mario-try |
| Jesus Martinez | Developer | jxsus890 |
| Amily Yepes | Developer | |
