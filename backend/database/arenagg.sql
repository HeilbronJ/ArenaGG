-- =====================================================
-- ArenaGG - Base de datos (MySQL 8+ / MariaDB 10.5+)
-- Convención: activo = 1 (activo) / 0 (inactivo). Nunca se borra nada real.
-- =====================================================
CREATE DATABASE IF NOT EXISTS arenagg
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE arenagg;

-- ---------- ROLES Y USUARIOS ----------
CREATE TABLE roles (
  id     TINYINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(30) NOT NULL UNIQUE
);
INSERT INTO roles (nombre) VALUES ('jugador'), ('organizador'), ('admin');

CREATE TABLE usuarios (
  id               INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nombre_usuario   VARCHAR(30)  NOT NULL UNIQUE,
  correo           VARCHAR(120) NOT NULL UNIQUE,
  contrasena_hash  VARCHAR(255) NOT NULL,          -- bcrypt, nunca texto plano
  rol_id           TINYINT UNSIGNED NOT NULL DEFAULT 1,
  foto_url         VARCHAR(255) NULL,
  banner_url       VARCHAR(255) NULL,
  saldo_monedas    INT UNSIGNED NOT NULL DEFAULT 0, -- caché; la verdad está en monedas_movimientos
  activo           TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (rol_id) REFERENCES roles(id)
);

-- ---------- JUEGOS (el riel de tarjetas del index) ----------
CREATE TABLE juegos (
  id         SMALLINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nombre     VARCHAR(60) NOT NULL UNIQUE,
  clave      VARCHAR(60) NULL UNIQUE,
  categoria  VARCHAR(40) NULL,
  imagen_url VARCHAR(255) NULL,
  activo     TINYINT(1) NOT NULL DEFAULT 1
);

-- ---------- EQUIPOS ----------
CREATE TABLE equipos (
  id          INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nombre      VARCHAR(50) NOT NULL UNIQUE,
  logo_url    VARCHAR(255) NULL,
  banner_url  VARCHAR(255) NULL,
  activo      TINYINT(1) NOT NULL DEFAULT 1,
  creado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- El "líder" vive aquí: se es líder DE UN EQUIPO, no de toda la plataforma.
CREATE TABLE equipo_miembros (
  equipo_id   INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  es_lider    TINYINT(1) NOT NULL DEFAULT 0,
  unido_en    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activo      TINYINT(1) NOT NULL DEFAULT 1,       -- 0 = salió del equipo
  PRIMARY KEY (equipo_id, usuario_id),
  FOREIGN KEY (equipo_id)  REFERENCES equipos(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Invitaciones: el líder invita; solo al ACEPTAR se crea la fila en equipo_miembros.
CREATE TABLE equipo_invitaciones (
  id             INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  equipo_id      INT UNSIGNED NOT NULL,
  invitado_id    INT UNSIGNED NOT NULL,             -- jugador invitado
  invitador_id   INT UNSIGNED NOT NULL,             -- líder que invita
  estado         ENUM('pendiente','aceptada','rechazada','cancelada') NOT NULL DEFAULT 'pendiente',
  creada_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  respondida_en  DATETIME NULL,
  pendiente_de INT UNSIGNED GENERATED ALWAYS AS (IF(estado = 'pendiente', invitado_id, NULL)) VIRTUAL,
  FOREIGN KEY (equipo_id)    REFERENCES equipos(id),
  FOREIGN KEY (invitado_id)  REFERENCES usuarios(id),
  FOREIGN KEY (invitador_id) REFERENCES usuarios(id)
);

-- ---------- TORNEOS ----------
CREATE TABLE torneos (
  id                 INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  organizador_id     INT UNSIGNED NOT NULL,
  juego_id           SMALLINT UNSIGNED NOT NULL,
  nombre             VARCHAR(100) NOT NULL,
  descripcion        TEXT NULL,
  modalidad          ENUM('individual','equipos') NOT NULL,
  max_participantes  SMALLINT UNSIGNED NOT NULL,    -- jugadores o equipos, según modalidad
  jugadores_por_equipo TINYINT UNSIGNED NULL,       -- solo si modalidad = 'equipos'
  inscripcion_inicio DATETIME NOT NULL,
  inscripcion_fin    DATETIME NOT NULL,
  fecha_inicio       DATETIME NOT NULL,
  fecha_fin          DATETIME NULL,
  indicaciones       TEXT NULL,                     -- código de sala, etc. (solo inscritos)
  sala_indicaciones VARCHAR(40) NULL,
  indicaciones_actualizadas_en DATETIME NULL,
  calendario_generado_en DATETIME NULL,             -- evita generar el calendario más de una vez
  estado             ENUM('borrador','publicado','cancelado','finalizado') NOT NULL DEFAULT 'publicado',
  activo             TINYINT(1) NOT NULL DEFAULT 1,
  creado_en          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (organizador_id) REFERENCES usuarios(id),
  FOREIGN KEY (juego_id)       REFERENCES juegos(id),
  CHECK (inscripcion_inicio < inscripcion_fin),
  CHECK (inscripcion_fin <= fecha_inicio),
  CHECK (max_participantes BETWEEN 2 AND 16)
);
-- NO se guardan: "abierto", "en curso", "lleno", cupos disponibles -> se calculan con fechas y COUNT.

-- Monedas que paga cada puesto del torneo (1.º, 2.º, 3.º...)
CREATE TABLE torneo_premios (
  torneo_id INT UNSIGNED NOT NULL,
  puesto    TINYINT UNSIGNED NOT NULL,
  monedas   INT UNSIGNED NOT NULL,
  PRIMARY KEY (torneo_id, puesto),
  FOREIGN KEY (torneo_id) REFERENCES torneos(id)
);

-- ---------- INSCRIPCIONES ----------
-- Una fila = un participante en un torneo: o un equipo, o un jugador (nunca ambos).
CREATE TABLE inscripciones (
  id          INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  torneo_id   INT UNSIGNED NOT NULL,
  equipo_id   INT UNSIGNED NULL,
  usuario_id  INT UNSIGNED NULL,
  inscrito_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activo      TINYINT(1) NOT NULL DEFAULT 1,        -- 0 = se retiró
  FOREIGN KEY (torneo_id)  REFERENCES torneos(id),
  FOREIGN KEY (equipo_id)  REFERENCES equipos(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  UNIQUE (torneo_id, equipo_id),
  UNIQUE (torneo_id, usuario_id),
  CHECK ((equipo_id IS NULL) <> (usuario_id IS NULL))
);

-- ---------- PARTIDOS (calendario y tabla de posiciones) ----------
-- La tabla de posiciones NO se guarda: se calcula desde los resultados de aquí.
CREATE TABLE partidos (
  id             INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  torneo_id      INT UNSIGNED NOT NULL,
  ronda          VARCHAR(40) NULL,
  fecha_hora     DATETIME NOT NULL,
  inscripcion_a  INT UNSIGNED NOT NULL,
  inscripcion_b  INT UNSIGNED NOT NULL,
  puntaje_a      SMALLINT UNSIGNED NULL,
  puntaje_b      SMALLINT UNSIGNED NULL,
  ganador_id     INT UNSIGNED NULL,                 -- inscripción ganadora
  jugado         TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (torneo_id)     REFERENCES torneos(id),
  FOREIGN KEY (inscripcion_a) REFERENCES inscripciones(id),
  FOREIGN KEY (inscripcion_b) REFERENCES inscripciones(id),
  FOREIGN KEY (ganador_id)    REFERENCES inscripciones(id),
  CHECK (inscripcion_a <> inscripcion_b)
);

-- ---------- NOTIFICACIONES (sección del perfil) ----------
CREATE TABLE notificaciones (
  id         INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT UNSIGNED NOT NULL,
  mensaje    VARCHAR(255) NOT NULL,
  leida      TINYINT(1) NOT NULL DEFAULT 0,
  creada_en  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- ---------- SOLICITUDES PARA EL RANGO ORGANIZADOR ----------
CREATE TABLE solicitudes_organizador (
  id            INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  usuario_id    INT UNSIGNED NOT NULL,            -- quien pide el rol
  mensaje       VARCHAR(1000) NOT NULL,           -- por qué lo pide
  estado        ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  creada_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revisada_por  INT UNSIGNED NULL,                -- admin que la resolvió
  revisada_en   DATETIME NULL,
  respuesta     VARCHAR(255) NULL,                -- nota del admin (por ejemplo, el motivo de un rechazo)

  -- Truco: vale el id del usuario SOLO mientras la solicitud está pendiente (si no, NULL).
  -- Con UNIQUE, la BD impide dos solicitudes pendientes del mismo usuario.
  pendiente_de  INT UNSIGNED GENERATED ALWAYS AS (IF(estado = 'pendiente', usuario_id, NULL)) VIRTUAL,
  UNIQUE (pendiente_de),

  FOREIGN KEY (usuario_id)   REFERENCES usuarios(id),
  FOREIGN KEY (revisada_por) REFERENCES usuarios(id)
);

-- ---------- SISTEMA DE MONEDAS ----------
-- Libro de movimientos: cantidad positiva = gana, negativa = gasta.
CREATE TABLE monedas_movimientos (
  id          INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  usuario_id  INT UNSIGNED NOT NULL,
  cantidad    INT NOT NULL,
  tipo        ENUM('premio_torneo','canje','ajuste_admin') NOT NULL,
  torneo_id   INT UNSIGNED NULL,
  descripcion VARCHAR(150) NULL,
  creado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (torneo_id)  REFERENCES torneos(id)
);

-- Catálogo de lo que se puede comprar con monedas (tarjetas de regalo, etc.)
CREATE TABLE recompensas (
  id            INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nombre        VARCHAR(80) NOT NULL,
  descripcion   VARCHAR(255) NULL,
  imagen_url    VARCHAR(255) NULL,
  costo_monedas INT UNSIGNED NOT NULL,
  stock         INT UNSIGNED NULL,                  -- NULL = ilimitado
  activo        TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE canjes (
  id             INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  usuario_id     INT UNSIGNED NOT NULL,
  recompensa_id  INT UNSIGNED NOT NULL,
  costo_monedas  INT UNSIGNED NOT NULL,             -- precio al momento del canje
  estado         ENUM('pendiente','entregado','rechazado') NOT NULL DEFAULT 'pendiente',
  codigo_entrega VARCHAR(100) NULL,                 -- código de la tarjeta, lo pone el admin
  creado_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id)    REFERENCES usuarios(id),
  FOREIGN KEY (recompensa_id) REFERENCES recompensas(id)
);

-- ---------- ÍNDICES ÚTILES ----------
CREATE INDEX idx_torneos_fechas  ON torneos (fecha_inicio, inscripcion_fin);
CREATE INDEX idx_inscr_torneo    ON inscripciones (torneo_id, activo);
CREATE INDEX idx_partidos_torneo ON partidos (torneo_id, fecha_hora);
CREATE INDEX idx_partidos_pendientes ON partidos (torneo_id, jugado);
CREATE INDEX idx_monedas_usuario ON monedas_movimientos (usuario_id, creado_en);
CREATE INDEX idx_invitaciones_invitado ON equipo_invitaciones (invitado_id, estado);
CREATE INDEX idx_solicitudes_estado ON solicitudes_organizador (estado, creada_en);
CREATE UNIQUE INDEX uq_invitacion_pendiente ON equipo_invitaciones (equipo_id, pendiente_de);
