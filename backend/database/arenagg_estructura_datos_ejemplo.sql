-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: arenagg
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `canjes`
--

DROP TABLE IF EXISTS `canjes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `canjes` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `usuario_id` int unsigned NOT NULL,
  `recompensa_id` int unsigned NOT NULL,
  `costo_monedas` int unsigned NOT NULL,
  `estado` enum('pendiente','entregado','rechazado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `codigo_entrega` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `recompensa_id` (`recompensa_id`),
  CONSTRAINT `canjes_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `canjes_ibfk_2` FOREIGN KEY (`recompensa_id`) REFERENCES `recompensas` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `canjes`
--

LOCK TABLES `canjes` WRITE;
/*!40000 ALTER TABLE `canjes` DISABLE KEYS */;
/*!40000 ALTER TABLE `canjes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipo_invitaciones`
--

DROP TABLE IF EXISTS `equipo_invitaciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipo_invitaciones` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `equipo_id` int unsigned NOT NULL,
  `invitado_id` int unsigned NOT NULL,
  `invitador_id` int unsigned NOT NULL,
  `estado` enum('pendiente','aceptada','rechazada','cancelada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `creada_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `respondida_en` datetime DEFAULT NULL,
  `pendiente_de` int unsigned GENERATED ALWAYS AS (if((`estado` = _utf8mb4'pendiente'),`invitado_id`,NULL)) VIRTUAL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_invitacion_pendiente` (`equipo_id`,`pendiente_de`),
  KEY `invitador_id` (`invitador_id`),
  KEY `idx_invitaciones_invitado` (`invitado_id`,`estado`),
  CONSTRAINT `equipo_invitaciones_ibfk_1` FOREIGN KEY (`equipo_id`) REFERENCES `equipos` (`id`),
  CONSTRAINT `equipo_invitaciones_ibfk_2` FOREIGN KEY (`invitado_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `equipo_invitaciones_ibfk_3` FOREIGN KEY (`invitador_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipo_invitaciones`
--

LOCK TABLES `equipo_invitaciones` WRITE;
/*!40000 ALTER TABLE `equipo_invitaciones` DISABLE KEYS */;
INSERT INTO `equipo_invitaciones` (`id`, `equipo_id`, `invitado_id`, `invitador_id`, `estado`, `creada_en`, `respondida_en`) VALUES (10,38,7,4,'aceptada','2026-12-12 18:55:20','2026-12-12 18:55:54');
/*!40000 ALTER TABLE `equipo_invitaciones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipo_miembros`
--

DROP TABLE IF EXISTS `equipo_miembros`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipo_miembros` (
  `equipo_id` int unsigned NOT NULL,
  `usuario_id` int unsigned NOT NULL,
  `es_lider` tinyint(1) NOT NULL DEFAULT '0',
  `unido_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`equipo_id`,`usuario_id`),
  KEY `usuario_id` (`usuario_id`),
  CONSTRAINT `equipo_miembros_ibfk_1` FOREIGN KEY (`equipo_id`) REFERENCES `equipos` (`id`),
  CONSTRAINT `equipo_miembros_ibfk_2` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipo_miembros`
--

LOCK TABLES `equipo_miembros` WRITE;
/*!40000 ALTER TABLE `equipo_miembros` DISABLE KEYS */;
INSERT INTO `equipo_miembros` VALUES (30,4,1,'2026-12-09 21:54:49',1),(31,4,1,'2026-12-09 21:56:20',1),(32,4,1,'2026-12-09 22:07:28',1),(38,4,1,'2026-12-12 17:25:36',1),(38,7,0,'2026-12-12 18:55:54',0),(45,4,1,'2026-12-17 12:56:02',1),(45,10,0,'2026-12-17 12:56:02',1),(45,11,0,'2026-12-17 12:56:02',1),(45,12,0,'2026-12-17 12:56:02',1),(45,13,0,'2026-12-17 12:56:02',1),(46,4,1,'2026-12-17 12:56:02',1),(46,14,0,'2026-12-17 12:56:02',1),(46,15,0,'2026-12-17 12:56:02',1),(46,16,0,'2026-12-17 12:56:02',1),(46,17,0,'2026-12-17 12:56:02',1),(47,4,1,'2026-12-17 12:56:02',1),(47,18,0,'2026-12-17 12:56:02',1),(47,19,0,'2026-12-17 12:56:02',1),(47,20,0,'2026-12-17 12:56:02',1),(47,21,0,'2026-12-17 12:56:02',1),(48,4,1,'2026-12-17 12:56:02',1),(48,22,0,'2026-12-17 12:56:02',1),(48,23,0,'2026-12-17 12:56:02',1),(48,24,0,'2026-12-17 12:56:02',1),(48,25,0,'2026-12-17 12:56:02',1),(49,4,1,'2026-12-13 13:14:13',1),(49,26,0,'2026-12-17 12:56:02',1),(49,27,0,'2026-12-17 12:56:02',1),(49,28,0,'2026-12-17 12:56:02',1),(49,29,0,'2026-12-17 12:56:02',1),(50,4,1,'2026-12-17 12:56:02',1),(50,30,0,'2026-12-17 12:56:02',1),(50,31,0,'2026-12-17 12:56:02',1),(50,32,0,'2026-12-17 12:56:02',1),(50,33,0,'2026-12-17 12:56:02',1),(51,4,1,'2026-12-17 12:56:02',1),(51,34,0,'2026-12-17 12:56:02',1),(51,35,0,'2026-12-17 12:56:02',1),(51,36,0,'2026-12-17 12:56:02',1),(51,37,0,'2026-12-17 12:56:02',1),(52,4,1,'2026-12-17 12:56:02',1),(52,38,0,'2026-12-17 12:56:02',1),(52,39,0,'2026-12-17 12:56:02',1),(52,40,0,'2026-12-17 12:56:02',1),(52,41,0,'2026-12-17 12:56:02',1);
/*!40000 ALTER TABLE `equipo_miembros` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipos`
--

DROP TABLE IF EXISTS `equipos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipos` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logo_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `banner_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=53 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipos`
--

LOCK TABLES `equipos` WRITE;
/*!40000 ALTER TABLE `equipos` DISABLE KEYS */;
INSERT INTO `equipos` VALUES (30,'Pros','/uploads/4-1796871289727.jpg',NULL,0,'2026-12-09 21:54:49'),(31,'caca',NULL,NULL,0,'2026-12-09 21:56:20'),(32,'siuu','/uploads/4-1796872048049.jpg',NULL,1,'2026-12-09 22:07:28'),(38,'pro','/uploads/4-1797119687747.jpg','/uploads/4-1797119682535.jpg',1,'2026-12-12 17:25:36'),(45,'Los Costeños',NULL,NULL,1,'2026-12-13 13:11:09'),(46,'Barranquilla Esports',NULL,NULL,1,'2026-12-13 13:11:09'),(47,'Caribe Gaming',NULL,NULL,1,'2026-12-13 13:11:09'),(48,'Arena Wolves',NULL,NULL,1,'2026-12-13 13:11:09'),(49,'Prueba Torneo',NULL,NULL,1,'2026-12-13 13:14:13'),(50,'Demo Titans',NULL,NULL,1,'2026-12-17 12:56:02'),(51,'Demo Phoenix',NULL,NULL,1,'2026-12-17 12:56:02'),(52,'Demo Raptors',NULL,NULL,1,'2026-12-17 12:56:02');
/*!40000 ALTER TABLE `equipos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inscripciones`
--

DROP TABLE IF EXISTS `inscripciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inscripciones` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `torneo_id` int unsigned NOT NULL,
  `equipo_id` int unsigned DEFAULT NULL,
  `usuario_id` int unsigned DEFAULT NULL,
  `inscrito_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `torneo_id` (`torneo_id`,`equipo_id`),
  UNIQUE KEY `torneo_id_2` (`torneo_id`,`usuario_id`),
  KEY `equipo_id` (`equipo_id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `idx_inscr_torneo` (`torneo_id`,`activo`),
  CONSTRAINT `inscripciones_ibfk_1` FOREIGN KEY (`torneo_id`) REFERENCES `torneos` (`id`),
  CONSTRAINT `inscripciones_ibfk_2` FOREIGN KEY (`equipo_id`) REFERENCES `equipos` (`id`),
  CONSTRAINT `inscripciones_ibfk_3` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `inscripciones_chk_1` CHECK (((`equipo_id` is null) <> (`usuario_id` is null)))
) ENGINE=InnoDB AUTO_INCREMENT=181 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inscripciones`
--

LOCK TABLES `inscripciones` WRITE;
/*!40000 ALTER TABLE `inscripciones` DISABLE KEYS */;
INSERT INTO `inscripciones` VALUES (75,53,48,NULL,'2026-12-13 13:11:09',1),(76,53,46,NULL,'2026-12-13 13:11:09',1),(77,53,47,NULL,'2026-12-13 13:11:09',1),(78,53,45,NULL,'2026-12-13 13:11:09',1),(82,50,NULL,8,'2026-12-13 13:13:17',1),(83,50,NULL,4,'2026-12-13 18:45:52',1),(84,52,NULL,4,'2026-12-14 20:16:24',1),(88,51,45,NULL,'2026-11-03 23:21:22',1),(89,49,45,NULL,'2026-12-17 12:56:02',1),(90,48,45,NULL,'2026-12-04 18:21:22',1),(91,47,45,NULL,'2026-12-17 12:56:02',1),(92,46,45,NULL,'2026-12-17 12:56:02',1),(93,51,46,NULL,'2026-11-03 23:21:22',1),(94,49,46,NULL,'2026-12-17 12:56:02',1),(95,48,46,NULL,'2026-12-04 18:21:22',1),(96,47,46,NULL,'2026-12-17 12:56:02',1),(97,46,46,NULL,'2026-12-17 12:56:02',1),(98,51,47,NULL,'2026-11-03 23:21:22',1),(99,49,47,NULL,'2026-12-17 12:56:02',1),(100,48,47,NULL,'2026-12-04 18:21:22',1),(101,47,47,NULL,'2026-12-17 12:56:02',1),(102,46,47,NULL,'2026-12-17 12:56:02',1),(103,51,48,NULL,'2026-11-03 23:21:22',1),(104,49,48,NULL,'2026-12-17 12:56:02',1),(105,48,48,NULL,'2026-12-04 18:21:22',1),(106,47,48,NULL,'2026-12-17 12:56:02',1),(107,46,48,NULL,'2026-12-17 12:56:02',1),(108,51,49,NULL,'2026-11-03 23:21:22',1),(109,49,49,NULL,'2026-12-17 12:56:02',1),(110,48,49,NULL,'2026-12-04 18:21:22',1),(111,47,49,NULL,'2026-12-17 12:56:02',1),(112,46,49,NULL,'2026-12-17 12:56:02',1),(113,51,50,NULL,'2026-11-03 23:21:22',1),(114,49,50,NULL,'2026-12-17 12:56:02',1),(115,48,50,NULL,'2026-12-04 18:21:22',1),(116,47,50,NULL,'2026-12-17 12:56:02',1),(117,46,50,NULL,'2026-12-17 12:56:02',1),(118,51,51,NULL,'2026-11-03 23:21:22',1),(119,49,51,NULL,'2026-12-17 12:56:02',1),(120,48,51,NULL,'2026-12-04 18:21:22',1),(121,47,51,NULL,'2026-12-17 12:56:02',1),(122,46,51,NULL,'2026-12-17 12:56:02',1),(123,51,52,NULL,'2026-11-03 23:21:22',1),(124,49,52,NULL,'2026-12-17 12:56:02',1),(125,48,52,NULL,'2026-12-04 18:21:22',1),(126,47,52,NULL,'2026-12-17 12:56:02',1),(127,46,52,NULL,'2026-12-17 12:56:02',1),(151,50,NULL,7,'2026-12-17 12:56:02',1),(152,50,NULL,9,'2026-12-17 12:56:02',1),(153,50,NULL,10,'2026-12-17 12:56:02',1),(154,50,NULL,11,'2026-12-17 12:56:02',1),(155,50,NULL,12,'2026-12-17 12:56:02',1),(156,50,NULL,13,'2026-12-17 12:56:02',1),(157,50,NULL,14,'2026-12-17 12:56:02',1),(158,50,NULL,15,'2026-12-17 12:56:02',1),(159,50,NULL,16,'2026-12-17 12:56:02',1),(160,50,NULL,17,'2026-12-17 12:56:02',1),(161,50,NULL,18,'2026-12-17 12:56:02',1),(162,50,NULL,19,'2026-12-17 12:56:02',1),(163,50,NULL,20,'2026-12-17 12:56:02',1),(164,50,NULL,21,'2026-12-17 12:56:02',1),(166,52,NULL,7,'2026-12-17 12:56:02',1),(167,52,NULL,8,'2026-12-17 12:56:02',1),(168,52,NULL,9,'2026-12-17 12:56:02',1),(169,52,NULL,10,'2026-12-17 12:56:02',1),(170,52,NULL,11,'2026-12-17 12:56:02',1),(171,52,NULL,12,'2026-12-17 12:56:02',1),(172,52,NULL,13,'2026-12-17 12:56:02',1),(173,52,NULL,14,'2026-12-17 12:56:02',1),(174,52,NULL,15,'2026-12-17 12:56:02',1),(175,52,NULL,16,'2026-12-17 12:56:02',1),(176,52,NULL,17,'2026-12-17 12:56:02',1),(177,52,NULL,18,'2026-12-17 12:56:02',1),(178,52,NULL,19,'2026-12-17 12:56:02',1),(179,52,NULL,20,'2026-12-17 12:56:02',1),(180,52,NULL,21,'2026-12-17 12:56:02',1);
/*!40000 ALTER TABLE `inscripciones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `juegos`
--

DROP TABLE IF EXISTS `juegos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `juegos` (
  `id` smallint unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `clave` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `categoria` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `imagen_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`),
  UNIQUE KEY `clave` (`clave`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `juegos`
--

LOCK TABLES `juegos` WRITE;
/*!40000 ALTER TABLE `juegos` DISABLE KEYS */;
INSERT INTO `juegos` VALUES (1,'Valorant','valorant','FPS táctico','valorant.jpg',1),(2,'Counter-Strike 2','counter-strike-2','FPS táctico','cs.jpg',1),(3,'League of Legends','league-of-legends','MOBA','lol.jpg',1),(4,'Rocket League','rocket-league','Deportes','rl.jpg',1),(5,'Clash Royale','clash-royale','Estrategia','cr1.jpg',1),(6,'Fortnite','fortnite','Battle royale','fornite.jpg',1),(7,'Brawlhalla','brawlhalla','Lucha','brawlhalla.jpg',1);
/*!40000 ALTER TABLE `juegos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `monedas_movimientos`
--

DROP TABLE IF EXISTS `monedas_movimientos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `monedas_movimientos` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `usuario_id` int unsigned NOT NULL,
  `cantidad` int NOT NULL,
  `tipo` enum('premio_torneo','canje','ajuste_admin') COLLATE utf8mb4_unicode_ci NOT NULL,
  `torneo_id` int unsigned DEFAULT NULL,
  `descripcion` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `torneo_id` (`torneo_id`),
  KEY `idx_monedas_usuario` (`usuario_id`,`creado_en`),
  CONSTRAINT `monedas_movimientos_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `monedas_movimientos_ibfk_2` FOREIGN KEY (`torneo_id`) REFERENCES `torneos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `monedas_movimientos`
--

LOCK TABLES `monedas_movimientos` WRITE;
/*!40000 ALTER TABLE `monedas_movimientos` DISABLE KEYS */;
/*!40000 ALTER TABLE `monedas_movimientos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notificaciones`
--

DROP TABLE IF EXISTS `notificaciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notificaciones` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `usuario_id` int unsigned NOT NULL,
  `mensaje` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `leida` tinyint(1) NOT NULL DEFAULT '0',
  `creada_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  CONSTRAINT `notificaciones_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notificaciones`
--

LOCK TABLES `notificaciones` WRITE;
/*!40000 ALTER TABLE `notificaciones` DISABLE KEYS */;
INSERT INTO `notificaciones` VALUES (1,2,'Ahora eres el líder del equipo Prueba Detalle.',0,'2026-12-11 19:13:58'),(15,7,'Jugador te invitó al equipo pro.',0,'2026-12-12 18:55:20'),(16,4,'Invitado1 aceptó tu invitación a pro.',0,'2026-12-12 18:55:54');
/*!40000 ALTER TABLE `notificaciones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `partidos`
--

DROP TABLE IF EXISTS `partidos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `partidos` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `torneo_id` int unsigned NOT NULL,
  `ronda` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_hora` datetime NOT NULL,
  `inscripcion_a` int unsigned NOT NULL,
  `inscripcion_b` int unsigned NOT NULL,
  `puntaje_a` smallint unsigned DEFAULT NULL,
  `puntaje_b` smallint unsigned DEFAULT NULL,
  `ganador_id` int unsigned DEFAULT NULL,
  `jugado` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `torneo_id` (`torneo_id`),
  KEY `inscripcion_a` (`inscripcion_a`),
  KEY `inscripcion_b` (`inscripcion_b`),
  KEY `ganador_id` (`ganador_id`),
  CONSTRAINT `partidos_ibfk_1` FOREIGN KEY (`torneo_id`) REFERENCES `torneos` (`id`),
  CONSTRAINT `partidos_ibfk_2` FOREIGN KEY (`inscripcion_a`) REFERENCES `inscripciones` (`id`),
  CONSTRAINT `partidos_ibfk_3` FOREIGN KEY (`inscripcion_b`) REFERENCES `inscripciones` (`id`),
  CONSTRAINT `partidos_ibfk_4` FOREIGN KEY (`ganador_id`) REFERENCES `inscripciones` (`id`),
  CONSTRAINT `partidos_chk_1` CHECK ((`inscripcion_a` <> `inscripcion_b`))
) ENGINE=InnoDB AUTO_INCREMENT=561 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `partidos`
--

LOCK TABLES `partidos` WRITE;
/*!40000 ALTER TABLE `partidos` DISABLE KEYS */;
INSERT INTO `partidos` VALUES (38,53,'Jornada 1','2026-12-11 13:11:09',78,76,13,9,78,1),(39,53,'Jornada 1','2026-12-11 13:11:09',77,75,7,13,75,1),(40,53,'Jornada 2','2026-12-12 13:11:09',78,77,11,11,NULL,1),(41,53,'Jornada 2','2026-12-12 13:11:09',76,75,10,13,75,1),(42,53,'Jornada 3','2026-12-14 13:11:09',78,75,NULL,NULL,NULL,0),(43,53,'Jornada 3','2026-12-14 13:11:09',76,77,NULL,NULL,NULL,0),(44,53,'Jornada 1','2026-12-07 23:21:22',75,78,10,10,NULL,1),(45,53,'Jornada 1','2026-12-07 23:21:22',76,77,NULL,NULL,NULL,0),(46,53,'Jornada 2','2026-12-08 23:21:22',75,77,NULL,NULL,NULL,0),(47,53,'Jornada 2','2026-12-08 23:21:22',78,76,NULL,NULL,NULL,0),(48,53,'Jornada 3','2026-12-09 23:21:22',75,76,NULL,NULL,NULL,0),(49,53,'Jornada 3','2026-12-09 23:21:22',77,78,NULL,NULL,NULL,0),(50,46,'Jornada 1','2026-12-19 09:24:00',92,97,NULL,NULL,NULL,0),(51,46,'Jornada 1','2026-12-19 09:24:00',92,102,NULL,NULL,NULL,0),(52,46,'Jornada 1','2026-12-19 09:24:00',92,107,NULL,NULL,NULL,0),(53,46,'Jornada 1','2026-12-19 09:24:00',92,112,NULL,NULL,NULL,0),(54,46,'Jornada 1','2026-12-19 09:24:00',92,117,NULL,NULL,NULL,0),(55,46,'Jornada 1','2026-12-19 09:24:00',92,122,NULL,NULL,NULL,0),(56,46,'Jornada 1','2026-12-19 09:24:00',92,127,NULL,NULL,NULL,0),(57,46,'Jornada 1','2026-12-19 09:24:00',97,102,NULL,NULL,NULL,0),(58,46,'Jornada 2','2026-12-20 09:24:00',97,107,NULL,NULL,NULL,0),(59,46,'Jornada 2','2026-12-20 09:24:00',97,112,NULL,NULL,NULL,0),(60,46,'Jornada 2','2026-12-20 09:24:00',97,117,NULL,NULL,NULL,0),(61,46,'Jornada 2','2026-12-20 09:24:00',97,122,NULL,NULL,NULL,0),(62,46,'Jornada 2','2026-12-20 09:24:00',97,127,NULL,NULL,NULL,0),(63,46,'Jornada 2','2026-12-20 09:24:00',102,107,NULL,NULL,NULL,0),(64,46,'Jornada 2','2026-12-20 09:24:00',102,112,NULL,NULL,NULL,0),(65,46,'Jornada 2','2026-12-20 09:24:00',102,117,NULL,NULL,NULL,0),(66,46,'Jornada 3','2026-12-21 09:24:00',102,122,NULL,NULL,NULL,0),(67,46,'Jornada 3','2026-12-21 09:24:00',102,127,NULL,NULL,NULL,0),(68,46,'Jornada 3','2026-12-21 09:24:00',107,112,NULL,NULL,NULL,0),(69,46,'Jornada 3','2026-12-21 09:24:00',107,117,NULL,NULL,NULL,0),(70,46,'Jornada 3','2026-12-21 09:24:00',107,122,NULL,NULL,NULL,0),(71,46,'Jornada 3','2026-12-21 09:24:00',107,127,NULL,NULL,NULL,0),(72,46,'Jornada 3','2026-12-21 09:24:00',112,117,NULL,NULL,NULL,0),(73,46,'Jornada 3','2026-12-21 09:24:00',112,122,NULL,NULL,NULL,0),(74,46,'Jornada 4','2026-12-22 09:24:00',112,127,NULL,NULL,NULL,0),(75,46,'Jornada 4','2026-12-22 09:24:00',117,122,NULL,NULL,NULL,0),(76,46,'Jornada 4','2026-12-22 09:24:00',117,127,NULL,NULL,NULL,0),(77,46,'Jornada 4','2026-12-22 09:24:00',122,127,NULL,NULL,NULL,0),(78,47,'Jornada 1','2026-12-19 18:21:22',91,96,NULL,NULL,NULL,0),(79,47,'Jornada 1','2026-12-19 18:21:22',91,101,NULL,NULL,NULL,0),(80,47,'Jornada 1','2026-12-19 18:21:22',91,106,NULL,NULL,NULL,0),(81,47,'Jornada 1','2026-12-19 18:21:22',91,111,NULL,NULL,NULL,0),(82,47,'Jornada 1','2026-12-19 18:21:22',91,116,NULL,NULL,NULL,0),(83,47,'Jornada 1','2026-12-19 18:21:22',91,121,NULL,NULL,NULL,0),(84,47,'Jornada 1','2026-12-19 18:21:22',91,126,NULL,NULL,NULL,0),(85,47,'Jornada 1','2026-12-19 18:21:22',96,101,NULL,NULL,NULL,0),(86,47,'Jornada 2','2026-12-20 18:21:22',96,106,NULL,NULL,NULL,0),(87,47,'Jornada 2','2026-12-20 18:21:22',96,111,NULL,NULL,NULL,0),(88,47,'Jornada 2','2026-12-20 18:21:22',96,116,NULL,NULL,NULL,0),(89,47,'Jornada 2','2026-12-20 18:21:22',96,121,NULL,NULL,NULL,0),(90,47,'Jornada 2','2026-12-20 18:21:22',96,126,NULL,NULL,NULL,0),(91,47,'Jornada 2','2026-12-20 18:21:22',101,106,NULL,NULL,NULL,0),(92,47,'Jornada 2','2026-12-20 18:21:22',101,111,NULL,NULL,NULL,0),(93,47,'Jornada 2','2026-12-20 18:21:22',101,116,NULL,NULL,NULL,0),(94,47,'Jornada 3','2026-12-21 18:21:22',101,121,NULL,NULL,NULL,0),(95,47,'Jornada 3','2026-12-21 18:21:22',101,126,NULL,NULL,NULL,0),(96,47,'Jornada 3','2026-12-21 18:21:22',106,111,NULL,NULL,NULL,0),(97,47,'Jornada 3','2026-12-21 18:21:22',106,116,NULL,NULL,NULL,0),(98,47,'Jornada 3','2026-12-21 18:21:22',106,121,NULL,NULL,NULL,0),(99,47,'Jornada 3','2026-12-21 18:21:22',106,126,NULL,NULL,NULL,0),(100,47,'Jornada 3','2026-12-21 18:21:22',111,116,NULL,NULL,NULL,0),(101,47,'Jornada 3','2026-12-21 18:21:22',111,121,NULL,NULL,NULL,0),(102,47,'Jornada 4','2026-12-22 18:21:22',111,126,NULL,NULL,NULL,0),(103,47,'Jornada 4','2026-12-22 18:21:22',116,121,NULL,NULL,NULL,0),(104,47,'Jornada 4','2026-12-22 18:21:22',116,126,NULL,NULL,NULL,0),(105,47,'Jornada 4','2026-12-22 18:21:22',121,126,NULL,NULL,NULL,0),(106,48,'Jornada 1','2026-12-05 18:21:22',90,95,8,12,95,1),(107,48,'Jornada 1','2026-12-05 18:21:22',90,100,11,8,90,1),(108,48,'Jornada 1','2026-12-05 18:21:22',90,105,14,15,105,1),(109,48,'Jornada 1','2026-12-05 18:21:22',90,110,6,11,110,1),(110,48,'Jornada 1','2026-12-05 18:21:22',90,115,9,7,NULL,1),(111,48,'Jornada 1','2026-12-05 18:21:22',90,120,12,14,120,1),(112,48,'Jornada 1','2026-12-05 18:21:22',90,125,15,10,90,1),(113,48,'Jornada 1','2026-12-05 18:21:22',95,100,7,6,95,1),(114,48,'Jornada 2','2026-12-06 18:21:22',95,105,10,13,105,1),(115,48,'Jornada 2','2026-12-06 18:21:22',95,110,13,9,NULL,1),(116,48,'Jornada 2','2026-12-06 18:21:22',95,115,5,5,NULL,1),(117,48,'Jornada 2','2026-12-06 18:21:22',95,120,8,12,120,1),(118,48,'Jornada 2','2026-12-06 18:21:22',95,125,11,8,95,1),(119,48,'Jornada 2','2026-12-06 18:21:22',100,105,14,15,105,1),(120,48,'Jornada 2','2026-12-06 18:21:22',100,110,6,11,NULL,1),(121,48,'Jornada 2','2026-12-06 18:21:22',100,115,9,7,100,1),(122,48,'Jornada 3','2026-12-07 18:21:22',100,120,12,14,120,1),(123,48,'Jornada 3','2026-12-07 18:21:22',100,125,15,10,100,1),(124,48,'Jornada 3','2026-12-07 18:21:22',105,110,7,6,105,1),(125,48,'Jornada 3','2026-12-07 18:21:22',105,115,10,13,NULL,1),(126,48,'Jornada 3','2026-12-07 18:21:22',105,120,13,9,105,1),(127,48,'Jornada 3','2026-12-07 18:21:22',105,125,5,5,NULL,1),(128,48,'Jornada 3','2026-12-07 18:21:22',110,115,8,12,115,1),(129,48,'Jornada 3','2026-12-07 18:21:22',110,120,11,8,110,1),(130,48,'Jornada 4','2026-12-08 18:21:22',110,125,14,15,NULL,1),(131,48,'Jornada 4','2026-12-08 18:21:22',115,120,6,11,120,1),(132,48,'Jornada 4','2026-12-08 18:21:22',115,125,9,7,115,1),(133,48,'Jornada 4','2026-12-08 18:21:22',120,125,12,14,125,1),(134,49,'Jornada 1','2026-12-29 18:21:22',89,94,NULL,NULL,NULL,0),(135,49,'Jornada 1','2026-12-29 18:21:22',89,99,NULL,NULL,NULL,0),(136,49,'Jornada 1','2026-12-29 18:21:22',89,104,NULL,NULL,NULL,0),(137,49,'Jornada 1','2026-12-29 18:21:22',89,109,NULL,NULL,NULL,0),(138,49,'Jornada 1','2026-12-29 18:21:22',89,114,NULL,NULL,NULL,0),(139,49,'Jornada 1','2026-12-29 18:21:22',89,119,NULL,NULL,NULL,0),(140,49,'Jornada 1','2026-12-29 18:21:22',89,124,NULL,NULL,NULL,0),(141,49,'Jornada 1','2026-12-29 18:21:22',94,99,NULL,NULL,NULL,0),(142,49,'Jornada 2','2026-12-30 18:21:22',94,104,NULL,NULL,NULL,0),(143,49,'Jornada 2','2026-12-30 18:21:22',94,109,NULL,NULL,NULL,0),(144,49,'Jornada 2','2026-12-30 18:21:22',94,114,NULL,NULL,NULL,0),(145,49,'Jornada 2','2026-12-30 18:21:22',94,119,NULL,NULL,NULL,0),(146,49,'Jornada 2','2026-12-30 18:21:22',94,124,NULL,NULL,NULL,0),(147,49,'Jornada 2','2026-12-30 18:21:22',99,104,NULL,NULL,NULL,0),(148,49,'Jornada 2','2026-12-30 18:21:22',99,109,NULL,NULL,NULL,0),(149,49,'Jornada 2','2026-12-30 18:21:22',99,114,NULL,NULL,NULL,0),(150,49,'Jornada 3','2026-12-31 18:21:22',99,119,NULL,NULL,NULL,0),(151,49,'Jornada 3','2026-12-31 18:21:22',99,124,NULL,NULL,NULL,0),(152,49,'Jornada 3','2026-12-31 18:21:22',104,109,NULL,NULL,NULL,0),(153,49,'Jornada 3','2026-12-31 18:21:22',104,114,NULL,NULL,NULL,0),(154,49,'Jornada 3','2026-12-31 18:21:22',104,119,NULL,NULL,NULL,0),(155,49,'Jornada 3','2026-12-31 18:21:22',104,124,NULL,NULL,NULL,0),(156,49,'Jornada 3','2026-12-31 18:21:22',109,114,NULL,NULL,NULL,0),(157,49,'Jornada 3','2026-12-31 18:21:22',109,119,NULL,NULL,NULL,0),(158,49,'Jornada 4','2027-01-01 18:21:22',109,124,NULL,NULL,NULL,0),(159,49,'Jornada 4','2027-01-01 18:21:22',114,119,NULL,NULL,NULL,0),(160,49,'Jornada 4','2027-01-01 18:21:22',114,124,NULL,NULL,NULL,0),(161,49,'Jornada 4','2027-01-01 18:21:22',119,124,NULL,NULL,NULL,0),(162,50,'Jornada 1','2026-12-20 04:11:00',82,83,NULL,NULL,NULL,0),(163,50,'Jornada 1','2026-12-20 04:11:00',82,151,NULL,NULL,NULL,0),(164,50,'Jornada 1','2026-12-20 04:11:00',82,152,NULL,NULL,NULL,0),(165,50,'Jornada 1','2026-12-20 04:11:00',82,153,NULL,NULL,NULL,0),(166,50,'Jornada 1','2026-12-20 04:11:00',82,154,NULL,NULL,NULL,0),(167,50,'Jornada 1','2026-12-20 04:11:00',82,155,NULL,NULL,NULL,0),(168,50,'Jornada 1','2026-12-20 04:11:00',82,156,NULL,NULL,NULL,0),(169,50,'Jornada 1','2026-12-20 04:11:00',82,157,NULL,NULL,NULL,0),(170,50,'Jornada 2','2026-12-21 04:11:00',82,158,NULL,NULL,NULL,0),(171,50,'Jornada 2','2026-12-21 04:11:00',82,159,NULL,NULL,NULL,0),(172,50,'Jornada 2','2026-12-21 04:11:00',82,160,NULL,NULL,NULL,0),(173,50,'Jornada 2','2026-12-21 04:11:00',82,161,NULL,NULL,NULL,0),(174,50,'Jornada 2','2026-12-21 04:11:00',82,162,NULL,NULL,NULL,0),(175,50,'Jornada 2','2026-12-21 04:11:00',82,163,NULL,NULL,NULL,0),(176,50,'Jornada 2','2026-12-21 04:11:00',82,164,NULL,NULL,NULL,0),(177,50,'Jornada 2','2026-12-21 04:11:00',83,151,NULL,NULL,NULL,0),(178,50,'Jornada 3','2026-12-22 04:11:00',83,152,NULL,NULL,NULL,0),(179,50,'Jornada 3','2026-12-22 04:11:00',83,153,NULL,NULL,NULL,0),(180,50,'Jornada 3','2026-12-22 04:11:00',83,154,NULL,NULL,NULL,0),(181,50,'Jornada 3','2026-12-22 04:11:00',83,155,NULL,NULL,NULL,0),(182,50,'Jornada 3','2026-12-22 04:11:00',83,156,NULL,NULL,NULL,0),(183,50,'Jornada 3','2026-12-22 04:11:00',83,157,NULL,NULL,NULL,0),(184,50,'Jornada 3','2026-12-22 04:11:00',83,158,NULL,NULL,NULL,0),(185,50,'Jornada 3','2026-12-22 04:11:00',83,159,NULL,NULL,NULL,0),(186,50,'Jornada 4','2026-12-23 04:11:00',83,160,NULL,NULL,NULL,0),(187,50,'Jornada 4','2026-12-23 04:11:00',83,161,NULL,NULL,NULL,0),(188,50,'Jornada 4','2026-12-23 04:11:00',83,162,NULL,NULL,NULL,0),(189,50,'Jornada 4','2026-12-23 04:11:00',83,163,NULL,NULL,NULL,0),(190,50,'Jornada 4','2026-12-23 04:11:00',83,164,NULL,NULL,NULL,0),(191,50,'Jornada 4','2026-12-23 04:11:00',151,152,NULL,NULL,NULL,0),(192,50,'Jornada 4','2026-12-23 04:11:00',151,153,NULL,NULL,NULL,0),(193,50,'Jornada 4','2026-12-23 04:11:00',151,154,NULL,NULL,NULL,0),(194,50,'Jornada 5','2026-12-24 04:11:00',151,155,NULL,NULL,NULL,0),(195,50,'Jornada 5','2026-12-24 04:11:00',151,156,NULL,NULL,NULL,0),(196,50,'Jornada 5','2026-12-24 04:11:00',151,157,NULL,NULL,NULL,0),(197,50,'Jornada 5','2026-12-24 04:11:00',151,158,NULL,NULL,NULL,0),(198,50,'Jornada 5','2026-12-24 04:11:00',151,159,NULL,NULL,NULL,0),(199,50,'Jornada 5','2026-12-24 04:11:00',151,160,NULL,NULL,NULL,0),(200,50,'Jornada 5','2026-12-24 04:11:00',151,161,NULL,NULL,NULL,0),(201,50,'Jornada 5','2026-12-24 04:11:00',151,162,NULL,NULL,NULL,0),(202,50,'Jornada 6','2026-12-25 04:11:00',151,163,NULL,NULL,NULL,0),(203,50,'Jornada 6','2026-12-25 04:11:00',151,164,NULL,NULL,NULL,0),(204,50,'Jornada 6','2026-12-25 04:11:00',152,153,NULL,NULL,NULL,0),(205,50,'Jornada 6','2026-12-25 04:11:00',152,154,NULL,NULL,NULL,0),(206,50,'Jornada 6','2026-12-25 04:11:00',152,155,NULL,NULL,NULL,0),(207,50,'Jornada 6','2026-12-25 04:11:00',152,156,NULL,NULL,NULL,0),(208,50,'Jornada 6','2026-12-25 04:11:00',152,157,NULL,NULL,NULL,0),(209,50,'Jornada 6','2026-12-25 04:11:00',152,158,NULL,NULL,NULL,0),(210,50,'Jornada 7','2026-12-26 04:11:00',152,159,NULL,NULL,NULL,0),(211,50,'Jornada 7','2026-12-26 04:11:00',152,160,NULL,NULL,NULL,0),(212,50,'Jornada 7','2026-12-26 04:11:00',152,161,NULL,NULL,NULL,0),(213,50,'Jornada 7','2026-12-26 04:11:00',152,162,NULL,NULL,NULL,0),(214,50,'Jornada 7','2026-12-26 04:11:00',152,163,NULL,NULL,NULL,0),(215,50,'Jornada 7','2026-12-26 04:11:00',152,164,NULL,NULL,NULL,0),(216,50,'Jornada 7','2026-12-26 04:11:00',153,154,NULL,NULL,NULL,0),(217,50,'Jornada 7','2026-12-26 04:11:00',153,155,NULL,NULL,NULL,0),(218,50,'Jornada 8','2026-12-27 04:11:00',153,156,NULL,NULL,NULL,0),(219,50,'Jornada 8','2026-12-27 04:11:00',153,157,NULL,NULL,NULL,0),(220,50,'Jornada 8','2026-12-27 04:11:00',153,158,NULL,NULL,NULL,0),(221,50,'Jornada 8','2026-12-27 04:11:00',153,159,NULL,NULL,NULL,0),(222,50,'Jornada 8','2026-12-27 04:11:00',153,160,NULL,NULL,NULL,0),(223,50,'Jornada 8','2026-12-27 04:11:00',153,161,NULL,NULL,NULL,0),(224,50,'Jornada 8','2026-12-27 04:11:00',153,162,NULL,NULL,NULL,0),(225,50,'Jornada 8','2026-12-27 04:11:00',153,163,NULL,NULL,NULL,0),(226,50,'Jornada 9','2026-12-28 04:11:00',153,164,NULL,NULL,NULL,0),(227,50,'Jornada 9','2026-12-28 04:11:00',154,155,NULL,NULL,NULL,0),(228,50,'Jornada 9','2026-12-28 04:11:00',154,156,NULL,NULL,NULL,0),(229,50,'Jornada 9','2026-12-28 04:11:00',154,157,NULL,NULL,NULL,0),(230,50,'Jornada 9','2026-12-28 04:11:00',154,158,NULL,NULL,NULL,0),(231,50,'Jornada 9','2026-12-28 04:11:00',154,159,NULL,NULL,NULL,0),(232,50,'Jornada 9','2026-12-28 04:11:00',154,160,NULL,NULL,NULL,0),(233,50,'Jornada 9','2026-12-28 04:11:00',154,161,NULL,NULL,NULL,0),(234,50,'Jornada 10','2026-12-29 04:11:00',154,162,NULL,NULL,NULL,0),(235,50,'Jornada 10','2026-12-29 04:11:00',154,163,NULL,NULL,NULL,0),(236,50,'Jornada 10','2026-12-29 04:11:00',154,164,NULL,NULL,NULL,0),(237,50,'Jornada 10','2026-12-29 04:11:00',155,156,NULL,NULL,NULL,0),(238,50,'Jornada 10','2026-12-29 04:11:00',155,157,NULL,NULL,NULL,0),(239,50,'Jornada 10','2026-12-29 04:11:00',155,158,NULL,NULL,NULL,0),(240,50,'Jornada 10','2026-12-29 04:11:00',155,159,NULL,NULL,NULL,0),(241,50,'Jornada 10','2026-12-29 04:11:00',155,160,NULL,NULL,NULL,0),(242,50,'Jornada 11','2026-12-30 04:11:00',155,161,NULL,NULL,NULL,0),(243,50,'Jornada 11','2026-12-30 04:11:00',155,162,NULL,NULL,NULL,0),(244,50,'Jornada 11','2026-12-30 04:11:00',155,163,NULL,NULL,NULL,0),(245,50,'Jornada 11','2026-12-30 04:11:00',155,164,NULL,NULL,NULL,0),(246,50,'Jornada 11','2026-12-30 04:11:00',156,157,NULL,NULL,NULL,0),(247,50,'Jornada 11','2026-12-30 04:11:00',156,158,NULL,NULL,NULL,0),(248,50,'Jornada 11','2026-12-30 04:11:00',156,159,NULL,NULL,NULL,0),(249,50,'Jornada 11','2026-12-30 04:11:00',156,160,NULL,NULL,NULL,0),(250,50,'Jornada 12','2026-12-31 04:11:00',156,161,NULL,NULL,NULL,0),(251,50,'Jornada 12','2026-12-31 04:11:00',156,162,NULL,NULL,NULL,0),(252,50,'Jornada 12','2026-12-31 04:11:00',156,163,NULL,NULL,NULL,0),(253,50,'Jornada 12','2026-12-31 04:11:00',156,164,NULL,NULL,NULL,0),(254,50,'Jornada 12','2026-12-31 04:11:00',157,158,NULL,NULL,NULL,0),(255,50,'Jornada 12','2026-12-31 04:11:00',157,159,NULL,NULL,NULL,0),(256,50,'Jornada 12','2026-12-31 04:11:00',157,160,NULL,NULL,NULL,0),(257,50,'Jornada 12','2026-12-31 04:11:00',157,161,NULL,NULL,NULL,0),(258,50,'Jornada 13','2027-01-01 04:11:00',157,162,NULL,NULL,NULL,0),(259,50,'Jornada 13','2027-01-01 04:11:00',157,163,NULL,NULL,NULL,0),(260,50,'Jornada 13','2027-01-01 04:11:00',157,164,NULL,NULL,NULL,0),(261,50,'Jornada 13','2027-01-01 04:11:00',158,159,NULL,NULL,NULL,0),(262,50,'Jornada 13','2027-01-01 04:11:00',158,160,NULL,NULL,NULL,0),(263,50,'Jornada 13','2027-01-01 04:11:00',158,161,NULL,NULL,NULL,0),(264,50,'Jornada 13','2027-01-01 04:11:00',158,162,NULL,NULL,NULL,0),(265,50,'Jornada 13','2027-01-01 04:11:00',158,163,NULL,NULL,NULL,0),(266,50,'Jornada 14','2027-01-02 04:11:00',158,164,NULL,NULL,NULL,0),(267,50,'Jornada 14','2027-01-02 04:11:00',159,160,NULL,NULL,NULL,0),(268,50,'Jornada 14','2027-01-02 04:11:00',159,161,NULL,NULL,NULL,0),(269,50,'Jornada 14','2027-01-02 04:11:00',159,162,NULL,NULL,NULL,0),(270,50,'Jornada 14','2027-01-02 04:11:00',159,163,NULL,NULL,NULL,0),(271,50,'Jornada 14','2027-01-02 04:11:00',159,164,NULL,NULL,NULL,0),(272,50,'Jornada 14','2027-01-02 04:11:00',160,161,NULL,NULL,NULL,0),(273,50,'Jornada 14','2027-01-02 04:11:00',160,162,NULL,NULL,NULL,0),(274,50,'Jornada 15','2027-01-03 04:11:00',160,163,NULL,NULL,NULL,0),(275,50,'Jornada 15','2027-01-03 04:11:00',160,164,NULL,NULL,NULL,0),(276,50,'Jornada 15','2027-01-03 04:11:00',161,162,NULL,NULL,NULL,0),(277,50,'Jornada 15','2027-01-03 04:11:00',161,163,NULL,NULL,NULL,0),(278,50,'Jornada 15','2027-01-03 04:11:00',161,164,NULL,NULL,NULL,0),(279,50,'Jornada 15','2027-01-03 04:11:00',162,163,NULL,NULL,NULL,0),(280,50,'Jornada 15','2027-01-03 04:11:00',162,164,NULL,NULL,NULL,0),(281,50,'Jornada 15','2027-01-03 04:11:00',163,164,NULL,NULL,NULL,0),(282,51,'Jornada 1','2026-11-04 23:21:22',88,93,8,12,93,1),(283,51,'Jornada 1','2026-11-04 23:21:22',88,98,11,8,88,1),(284,51,'Jornada 1','2026-11-04 23:21:22',88,103,14,15,103,1),(285,51,'Jornada 1','2026-11-04 23:21:22',88,108,6,11,108,1),(286,51,'Jornada 1','2026-11-04 23:21:22',88,113,9,7,NULL,1),(287,51,'Jornada 1','2026-11-04 23:21:22',88,118,12,14,118,1),(288,51,'Jornada 1','2026-11-04 23:21:22',88,123,15,10,88,1),(289,51,'Jornada 1','2026-11-04 23:21:22',93,98,7,6,93,1),(290,51,'Jornada 2','2026-11-05 23:21:22',93,103,10,13,103,1),(291,51,'Jornada 2','2026-11-05 23:21:22',93,108,13,9,NULL,1),(292,51,'Jornada 2','2026-11-05 23:21:22',93,113,5,5,NULL,1),(293,51,'Jornada 2','2026-11-05 23:21:22',93,118,8,12,118,1),(294,51,'Jornada 2','2026-11-05 23:21:22',93,123,11,8,93,1),(295,51,'Jornada 2','2026-11-05 23:21:22',98,103,14,15,103,1),(296,51,'Jornada 2','2026-11-05 23:21:22',98,108,6,11,NULL,1),(297,51,'Jornada 2','2026-11-05 23:21:22',98,113,9,7,98,1),(298,51,'Jornada 3','2026-11-06 23:21:22',98,118,12,14,118,1),(299,51,'Jornada 3','2026-11-06 23:21:22',98,123,15,10,98,1),(300,51,'Jornada 3','2026-11-06 23:21:22',103,108,7,6,103,1),(301,51,'Jornada 3','2026-11-06 23:21:22',103,113,10,13,NULL,1),(302,51,'Jornada 3','2026-11-06 23:21:22',103,118,13,9,103,1),(303,51,'Jornada 3','2026-11-06 23:21:22',103,123,5,5,NULL,1),(304,51,'Jornada 3','2026-11-06 23:21:22',108,113,8,12,113,1),(305,51,'Jornada 3','2026-11-06 23:21:22',108,118,11,8,108,1),(306,51,'Jornada 4','2026-11-07 23:21:22',108,123,14,15,NULL,1),(307,51,'Jornada 4','2026-11-07 23:21:22',113,118,6,11,118,1),(308,51,'Jornada 4','2026-11-07 23:21:22',113,123,9,7,113,1),(309,51,'Jornada 4','2026-11-07 23:21:22',118,123,12,14,123,1),(310,52,'Jornada 1','2027-01-07 04:21:00',84,166,NULL,NULL,NULL,0),(311,52,'Jornada 1','2027-01-07 04:21:00',84,167,NULL,NULL,NULL,0),(312,52,'Jornada 1','2027-01-07 04:21:00',84,168,NULL,NULL,NULL,0),(313,52,'Jornada 1','2027-01-07 04:21:00',84,169,NULL,NULL,NULL,0),(314,52,'Jornada 1','2027-01-07 04:21:00',84,170,NULL,NULL,NULL,0),(315,52,'Jornada 1','2027-01-07 04:21:00',84,171,NULL,NULL,NULL,0),(316,52,'Jornada 1','2027-01-07 04:21:00',84,172,NULL,NULL,NULL,0),(317,52,'Jornada 1','2027-01-07 04:21:00',84,173,NULL,NULL,NULL,0),(318,52,'Jornada 2','2027-01-08 04:21:00',84,174,NULL,NULL,NULL,0),(319,52,'Jornada 2','2027-01-08 04:21:00',84,175,NULL,NULL,NULL,0),(320,52,'Jornada 2','2027-01-08 04:21:00',84,176,NULL,NULL,NULL,0),(321,52,'Jornada 2','2027-01-08 04:21:00',84,177,NULL,NULL,NULL,0),(322,52,'Jornada 2','2027-01-08 04:21:00',84,178,NULL,NULL,NULL,0),(323,52,'Jornada 2','2027-01-08 04:21:00',84,179,NULL,NULL,NULL,0),(324,52,'Jornada 2','2027-01-08 04:21:00',84,180,NULL,NULL,NULL,0),(325,52,'Jornada 2','2027-01-08 04:21:00',166,167,NULL,NULL,NULL,0),(326,52,'Jornada 3','2027-01-09 04:21:00',166,168,NULL,NULL,NULL,0),(327,52,'Jornada 3','2027-01-09 04:21:00',166,169,NULL,NULL,NULL,0),(328,52,'Jornada 3','2027-01-09 04:21:00',166,170,NULL,NULL,NULL,0),(329,52,'Jornada 3','2027-01-09 04:21:00',166,171,NULL,NULL,NULL,0),(330,52,'Jornada 3','2027-01-09 04:21:00',166,172,NULL,NULL,NULL,0),(331,52,'Jornada 3','2027-01-09 04:21:00',166,173,NULL,NULL,NULL,0),(332,52,'Jornada 3','2027-01-09 04:21:00',166,174,NULL,NULL,NULL,0),(333,52,'Jornada 3','2027-01-09 04:21:00',166,175,NULL,NULL,NULL,0),(334,52,'Jornada 4','2027-01-10 04:21:00',166,176,NULL,NULL,NULL,0),(335,52,'Jornada 4','2027-01-10 04:21:00',166,177,NULL,NULL,NULL,0),(336,52,'Jornada 4','2027-01-10 04:21:00',166,178,NULL,NULL,NULL,0),(337,52,'Jornada 4','2027-01-10 04:21:00',166,179,NULL,NULL,NULL,0),(338,52,'Jornada 4','2027-01-10 04:21:00',166,180,NULL,NULL,NULL,0),(339,52,'Jornada 4','2027-01-10 04:21:00',167,168,NULL,NULL,NULL,0),(340,52,'Jornada 4','2027-01-10 04:21:00',167,169,NULL,NULL,NULL,0),(341,52,'Jornada 4','2027-01-10 04:21:00',167,170,NULL,NULL,NULL,0),(342,52,'Jornada 5','2027-01-11 04:21:00',167,171,NULL,NULL,NULL,0),(343,52,'Jornada 5','2027-01-11 04:21:00',167,172,NULL,NULL,NULL,0),(344,52,'Jornada 5','2027-01-11 04:21:00',167,173,NULL,NULL,NULL,0),(345,52,'Jornada 5','2027-01-11 04:21:00',167,174,NULL,NULL,NULL,0),(346,52,'Jornada 5','2027-01-11 04:21:00',167,175,NULL,NULL,NULL,0),(347,52,'Jornada 5','2027-01-11 04:21:00',167,176,NULL,NULL,NULL,0),(348,52,'Jornada 5','2027-01-11 04:21:00',167,177,NULL,NULL,NULL,0),(349,52,'Jornada 5','2027-01-11 04:21:00',167,178,NULL,NULL,NULL,0),(350,52,'Jornada 6','2027-01-12 04:21:00',167,179,NULL,NULL,NULL,0),(351,52,'Jornada 6','2027-01-12 04:21:00',167,180,NULL,NULL,NULL,0),(352,52,'Jornada 6','2027-01-12 04:21:00',168,169,NULL,NULL,NULL,0),(353,52,'Jornada 6','2027-01-12 04:21:00',168,170,NULL,NULL,NULL,0),(354,52,'Jornada 6','2027-01-12 04:21:00',168,171,NULL,NULL,NULL,0),(355,52,'Jornada 6','2027-01-12 04:21:00',168,172,NULL,NULL,NULL,0),(356,52,'Jornada 6','2027-01-12 04:21:00',168,173,NULL,NULL,NULL,0),(357,52,'Jornada 6','2027-01-12 04:21:00',168,174,NULL,NULL,NULL,0),(358,52,'Jornada 7','2027-01-13 04:21:00',168,175,NULL,NULL,NULL,0),(359,52,'Jornada 7','2027-01-13 04:21:00',168,176,NULL,NULL,NULL,0),(360,52,'Jornada 7','2027-01-13 04:21:00',168,177,NULL,NULL,NULL,0),(361,52,'Jornada 7','2027-01-13 04:21:00',168,178,NULL,NULL,NULL,0),(362,52,'Jornada 7','2027-01-13 04:21:00',168,179,NULL,NULL,NULL,0),(363,52,'Jornada 7','2027-01-13 04:21:00',168,180,NULL,NULL,NULL,0),(364,52,'Jornada 7','2027-01-13 04:21:00',169,170,NULL,NULL,NULL,0),(365,52,'Jornada 7','2027-01-13 04:21:00',169,171,NULL,NULL,NULL,0),(366,52,'Jornada 8','2027-01-14 04:21:00',169,172,NULL,NULL,NULL,0),(367,52,'Jornada 8','2027-01-14 04:21:00',169,173,NULL,NULL,NULL,0),(368,52,'Jornada 8','2027-01-14 04:21:00',169,174,NULL,NULL,NULL,0),(369,52,'Jornada 8','2027-01-14 04:21:00',169,175,NULL,NULL,NULL,0),(370,52,'Jornada 8','2027-01-14 04:21:00',169,176,NULL,NULL,NULL,0),(371,52,'Jornada 8','2027-01-14 04:21:00',169,177,NULL,NULL,NULL,0),(372,52,'Jornada 8','2027-01-14 04:21:00',169,178,NULL,NULL,NULL,0),(373,52,'Jornada 8','2027-01-14 04:21:00',169,179,NULL,NULL,NULL,0),(374,52,'Jornada 9','2027-01-15 04:21:00',169,180,NULL,NULL,NULL,0),(375,52,'Jornada 9','2027-01-15 04:21:00',170,171,NULL,NULL,NULL,0),(376,52,'Jornada 9','2027-01-15 04:21:00',170,172,NULL,NULL,NULL,0),(377,52,'Jornada 9','2027-01-15 04:21:00',170,173,NULL,NULL,NULL,0),(378,52,'Jornada 9','2027-01-15 04:21:00',170,174,NULL,NULL,NULL,0),(379,52,'Jornada 9','2027-01-15 04:21:00',170,175,NULL,NULL,NULL,0),(380,52,'Jornada 9','2027-01-15 04:21:00',170,176,NULL,NULL,NULL,0),(381,52,'Jornada 9','2027-01-15 04:21:00',170,177,NULL,NULL,NULL,0),(382,52,'Jornada 10','2027-01-16 04:21:00',170,178,NULL,NULL,NULL,0),(383,52,'Jornada 10','2027-01-16 04:21:00',170,179,NULL,NULL,NULL,0),(384,52,'Jornada 10','2027-01-16 04:21:00',170,180,NULL,NULL,NULL,0),(385,52,'Jornada 10','2027-01-16 04:21:00',171,172,NULL,NULL,NULL,0),(386,52,'Jornada 10','2027-01-16 04:21:00',171,173,NULL,NULL,NULL,0),(387,52,'Jornada 10','2027-01-16 04:21:00',171,174,NULL,NULL,NULL,0),(388,52,'Jornada 10','2027-01-16 04:21:00',171,175,NULL,NULL,NULL,0),(389,52,'Jornada 10','2027-01-16 04:21:00',171,176,NULL,NULL,NULL,0),(390,52,'Jornada 11','2027-01-17 04:21:00',171,177,NULL,NULL,NULL,0),(391,52,'Jornada 11','2027-01-17 04:21:00',171,178,NULL,NULL,NULL,0),(392,52,'Jornada 11','2027-01-17 04:21:00',171,179,NULL,NULL,NULL,0),(393,52,'Jornada 11','2027-01-17 04:21:00',171,180,NULL,NULL,NULL,0),(394,52,'Jornada 11','2027-01-17 04:21:00',172,173,NULL,NULL,NULL,0),(395,52,'Jornada 11','2027-01-17 04:21:00',172,174,NULL,NULL,NULL,0),(396,52,'Jornada 11','2027-01-17 04:21:00',172,175,NULL,NULL,NULL,0),(397,52,'Jornada 11','2027-01-17 04:21:00',172,176,NULL,NULL,NULL,0),(398,52,'Jornada 12','2027-01-18 04:21:00',172,177,NULL,NULL,NULL,0),(399,52,'Jornada 12','2027-01-18 04:21:00',172,178,NULL,NULL,NULL,0),(400,52,'Jornada 12','2027-01-18 04:21:00',172,179,NULL,NULL,NULL,0),(401,52,'Jornada 12','2027-01-18 04:21:00',172,180,NULL,NULL,NULL,0),(402,52,'Jornada 12','2027-01-18 04:21:00',173,174,NULL,NULL,NULL,0),(403,52,'Jornada 12','2027-01-18 04:21:00',173,175,NULL,NULL,NULL,0),(404,52,'Jornada 12','2027-01-18 04:21:00',173,176,NULL,NULL,NULL,0),(405,52,'Jornada 12','2027-01-18 04:21:00',173,177,NULL,NULL,NULL,0),(406,52,'Jornada 13','2027-01-19 04:21:00',173,178,NULL,NULL,NULL,0),(407,52,'Jornada 13','2027-01-19 04:21:00',173,179,NULL,NULL,NULL,0),(408,52,'Jornada 13','2027-01-19 04:21:00',173,180,NULL,NULL,NULL,0),(409,52,'Jornada 13','2027-01-19 04:21:00',174,175,NULL,NULL,NULL,0),(410,52,'Jornada 13','2027-01-19 04:21:00',174,176,NULL,NULL,NULL,0),(411,52,'Jornada 13','2027-01-19 04:21:00',174,177,NULL,NULL,NULL,0),(412,52,'Jornada 13','2027-01-19 04:21:00',174,178,NULL,NULL,NULL,0),(413,52,'Jornada 13','2027-01-19 04:21:00',174,179,NULL,NULL,NULL,0),(414,52,'Jornada 14','2027-01-20 04:21:00',174,180,NULL,NULL,NULL,0),(415,52,'Jornada 14','2027-01-20 04:21:00',175,176,NULL,NULL,NULL,0),(416,52,'Jornada 14','2027-01-20 04:21:00',175,177,NULL,NULL,NULL,0),(417,52,'Jornada 14','2027-01-20 04:21:00',175,178,NULL,NULL,NULL,0),(418,52,'Jornada 14','2027-01-20 04:21:00',175,179,NULL,NULL,NULL,0),(419,52,'Jornada 14','2027-01-20 04:21:00',175,180,NULL,NULL,NULL,0),(420,52,'Jornada 14','2027-01-20 04:21:00',176,177,NULL,NULL,NULL,0),(421,52,'Jornada 14','2027-01-20 04:21:00',176,178,NULL,NULL,NULL,0),(422,52,'Jornada 15','2027-01-21 04:21:00',176,179,NULL,NULL,NULL,0),(423,52,'Jornada 15','2027-01-21 04:21:00',176,180,NULL,NULL,NULL,0),(424,52,'Jornada 15','2027-01-21 04:21:00',177,178,NULL,NULL,NULL,0),(425,52,'Jornada 15','2027-01-21 04:21:00',177,179,NULL,NULL,NULL,0),(426,52,'Jornada 15','2027-01-21 04:21:00',177,180,NULL,NULL,NULL,0),(427,52,'Jornada 15','2027-01-21 04:21:00',178,179,NULL,NULL,NULL,0),(428,52,'Jornada 15','2027-01-21 04:21:00',178,180,NULL,NULL,NULL,0),(429,52,'Jornada 15','2027-01-21 04:21:00',179,180,NULL,NULL,NULL,0);
/*!40000 ALTER TABLE `partidos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `recompensas`
--

DROP TABLE IF EXISTS `recompensas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `recompensas` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `imagen_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `costo_monedas` int unsigned NOT NULL,
  `stock` int unsigned DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `recompensas`
--

LOCK TABLES `recompensas` WRITE;
/*!40000 ALTER TABLE `recompensas` DISABLE KEYS */;
/*!40000 ALTER TABLE `recompensas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` tinyint unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (3,'admin'),(1,'jugador'),(2,'organizador');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `solicitudes_organizador`
--

DROP TABLE IF EXISTS `solicitudes_organizador`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `solicitudes_organizador` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `usuario_id` int unsigned NOT NULL,
  `mensaje` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendiente','aprobada','rechazada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `creada_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `revisada_por` int unsigned DEFAULT NULL,
  `revisada_en` datetime DEFAULT NULL,
  `respuesta` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pendiente_de` int unsigned GENERATED ALWAYS AS (if((`estado` = _utf8mb4'pendiente'),`usuario_id`,NULL)) VIRTUAL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pendiente_de` (`pendiente_de`),
  KEY `usuario_id` (`usuario_id`),
  KEY `revisada_por` (`revisada_por`),
  KEY `idx_solicitudes_estado` (`estado`,`creada_en`),
  CONSTRAINT `solicitudes_organizador_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `solicitudes_organizador_ibfk_2` FOREIGN KEY (`revisada_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `solicitudes_organizador`
--

LOCK TABLES `solicitudes_organizador` WRITE;
/*!40000 ALTER TABLE `solicitudes_organizador` DISABLE KEYS */;
INSERT INTO `solicitudes_organizador` (`id`, `usuario_id`, `mensaje`, `estado`, `creada_en`, `revisada_por`, `revisada_en`, `respuesta`) VALUES (6,4,'Quiero organizar torneos en mi barrio, con más de 50 participantes','pendiente','2026-12-08 00:45:01',NULL,NULL,NULL);
/*!40000 ALTER TABLE `solicitudes_organizador` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `torneo_premios`
--

DROP TABLE IF EXISTS `torneo_premios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `torneo_premios` (
  `torneo_id` int unsigned NOT NULL,
  `puesto` tinyint unsigned NOT NULL,
  `monedas` int unsigned NOT NULL,
  PRIMARY KEY (`torneo_id`,`puesto`),
  CONSTRAINT `torneo_premios_ibfk_1` FOREIGN KEY (`torneo_id`) REFERENCES `torneos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `torneo_premios`
--

LOCK TABLES `torneo_premios` WRITE;
/*!40000 ALTER TABLE `torneo_premios` DISABLE KEYS */;
/*!40000 ALTER TABLE `torneo_premios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `torneos`
--

DROP TABLE IF EXISTS `torneos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `torneos` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `organizador_id` int unsigned NOT NULL,
  `juego_id` smallint unsigned NOT NULL,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci,
  `modalidad` enum('individual','equipos') COLLATE utf8mb4_unicode_ci NOT NULL,
  `max_participantes` smallint unsigned NOT NULL,
  `jugadores_por_equipo` tinyint unsigned DEFAULT NULL,
  `inscripcion_inicio` datetime NOT NULL,
  `inscripcion_fin` datetime NOT NULL,
  `fecha_inicio` datetime NOT NULL,
  `fecha_fin` datetime DEFAULT NULL,
  `indicaciones` text COLLATE utf8mb4_unicode_ci,
  `sala_indicaciones` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `indicaciones_actualizadas_en` datetime DEFAULT NULL,
  `calendario_generado_en` datetime DEFAULT NULL,
  `estado` enum('borrador','publicado','cancelado','finalizado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'publicado',
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `organizador_id` (`organizador_id`),
  KEY `juego_id` (`juego_id`),
  KEY `idx_torneos_fechas` (`fecha_inicio`,`inscripcion_fin`),
  CONSTRAINT `torneos_ibfk_1` FOREIGN KEY (`organizador_id`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `torneos_ibfk_2` FOREIGN KEY (`juego_id`) REFERENCES `juegos` (`id`),
  CONSTRAINT `torneos_chk_1` CHECK ((`inscripcion_inicio` < `inscripcion_fin`)),
  CONSTRAINT `torneos_chk_2` CHECK ((`inscripcion_fin` <= `fecha_inicio`))
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `torneos`
--

LOCK TABLES `torneos` WRITE;
/*!40000 ALTER TABLE `torneos` DISABLE KEYS */;
INSERT INTO `torneos` VALUES (46,2,1,'Copa Barrio',NULL,'equipos',16,5,'2026-12-03 09:24:00','2026-12-18 09:24:00','2026-12-19 09:24:00','2026-12-26 09:24:00',NULL,NULL,NULL,NULL,'publicado',1,'2026-12-09 18:21:22'),(47,2,2,'Clásico CS2',NULL,'equipos',16,5,'2026-11-19 18:21:22','2026-12-18 18:21:22','2026-12-19 18:21:22','2026-12-26 18:21:22',NULL,NULL,NULL,NULL,'publicado',1,'2026-12-09 18:21:22'),(48,2,3,'Liga Invocadores',NULL,'equipos',16,5,'2026-11-05 18:21:22','2026-12-04 18:21:22','2026-12-05 18:21:22','2026-12-12 18:21:22',NULL,NULL,NULL,NULL,'publicado',1,'2026-12-09 18:21:22'),(49,2,4,'Copa Trío',NULL,'equipos',8,3,'2026-11-29 18:21:22','2026-12-28 18:21:22','2026-12-29 18:21:22','2027-01-05 18:21:22','sdsds','sasd','2026-12-17 12:57:26',NULL,'publicado',1,'2026-12-09 18:21:22'),(50,2,5,'Duelo de Reyes',NULL,'individual',32,NULL,'2026-12-04 04:11:00','2026-12-19 04:11:00','2026-12-20 04:11:00','2026-12-27 04:11:00','Sala: REYES-77',NULL,NULL,NULL,'publicado',1,'2026-12-09 18:21:22'),(51,2,6,'Copa Escuadras',NULL,'equipos',16,4,'2026-10-05 23:21:22','2026-11-03 23:21:22','2026-11-04 23:21:22','2026-11-11 23:21:22',NULL,NULL,NULL,NULL,'publicado',1,'2026-12-09 18:21:22'),(52,2,7,'Arena Brawl',NULL,'individual',16,NULL,'2026-12-08 04:21:00','2026-12-17 04:21:00','2026-12-18 04:21:00','2026-12-19 04:21:00',NULL,NULL,NULL,NULL,'publicado',1,'2026-12-09 18:21:22'),(53,2,1,'Noche Táctica','Torneo de Valorant de una noche. Cuatro equipos, todos contra todos.','equipos',8,5,'2026-11-07 23:21:22','2026-12-06 23:21:22','2026-12-07 23:21:22','2026-12-14 23:21:22','okey','prueba2','2026-12-17 10:25:56','2026-12-17 11:56:26','publicado',1,'2026-12-09 18:21:22');
/*!40000 ALTER TABLE `torneos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre_usuario` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `correo` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contrasena_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rol_id` tinyint unsigned NOT NULL DEFAULT '1',
  `foto_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `banner_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `saldo_monedas` int unsigned NOT NULL DEFAULT '0',
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actualizado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre_usuario` (`nombre_usuario`),
  UNIQUE KEY `correo` (`correo`),
  KEY `rol_id` (`rol_id`),
  CONSTRAINT `usuarios_ibfk_1` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=46 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (2,'Organizador','organizador@arenagg.com','$2b$10$r05tyGXiCNya66/O/LpdIeBBCFG8rqXIAf11si4NDx6gzkVw61ldG',2,NULL,NULL,0,1,'2026-12-06 20:58:39','2026-12-11 18:49:09'),(3,'Admin','admin@arenagg.com','$2b$10$zTQq.nYoxcu9HsGZ7Fbmw.lf5JN6c/Y45q.cXr5PvMf7ghbNqY9Ni',3,'/uploads/3-1796703506838.jpg','/uploads/3-1797292217605.jpg',0,1,'2026-12-06 20:58:39','2026-12-14 18:50:17'),(4,'Jugador','jugador@arenagg.com','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,'/uploads/4-1797038502597.jpg','/uploads/4-1797036345229.jpg',0,1,'2026-12-06 20:58:39','2026-12-11 20:21:42'),(6,'borrar12345@gmail.com','borrar@gmail.com','$2b$10$baaKOoIXWWqTdroT2xnLDegLo/GVE7nrLKkpSqI6X5TldsdFiHf5C',1,NULL,NULL,0,0,'2026-12-07 22:58:33','2026-12-07 23:01:00'),(7,'Invitado1','invitado1@correo.com','$2b$10$U4D6K2q.KqIraChDnvXciOBjfNcfBvuQt478EvHSYqqcsfnxH9cu6',1,NULL,NULL,0,1,'2026-12-12 17:40:45','2026-12-14 18:44:37'),(8,'Invitado2','invitado2@correo.com','$2b$10$SR34qvOj0GmCRFQjk2966.zCrEaqlMLBbjef72G1Ff2XLJCv.HWZC',1,NULL,NULL,0,1,'2026-12-12 17:41:07','2026-12-12 17:41:07'),(9,'DemoJugador01','demo.jugador01@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(10,'DemoJugador02','demo.jugador02@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(11,'DemoJugador03','demo.jugador03@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(12,'DemoJugador04','demo.jugador04@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(13,'DemoJugador05','demo.jugador05@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(14,'DemoJugador06','demo.jugador06@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(15,'DemoJugador07','demo.jugador07@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(16,'DemoJugador08','demo.jugador08@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(17,'DemoJugador09','demo.jugador09@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(18,'DemoJugador10','demo.jugador10@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(19,'DemoJugador11','demo.jugador11@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(20,'DemoJugador12','demo.jugador12@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(21,'DemoJugador13','demo.jugador13@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(22,'DemoJugador14','demo.jugador14@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(23,'DemoJugador15','demo.jugador15@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(24,'DemoJugador16','demo.jugador16@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(25,'DemoJugador17','demo.jugador17@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(26,'DemoJugador18','demo.jugador18@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(27,'DemoJugador19','demo.jugador19@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(28,'DemoJugador20','demo.jugador20@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(29,'DemoJugador21','demo.jugador21@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(30,'DemoJugador22','demo.jugador22@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(31,'DemoJugador23','demo.jugador23@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(32,'DemoJugador24','demo.jugador24@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(33,'DemoJugador25','demo.jugador25@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(34,'DemoJugador26','demo.jugador26@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(35,'DemoJugador27','demo.jugador27@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(36,'DemoJugador28','demo.jugador28@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(37,'DemoJugador29','demo.jugador29@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(38,'DemoJugador30','demo.jugador30@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(39,'DemoJugador31','demo.jugador31@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(40,'DemoJugador32','demo.jugador32@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(41,'DemoJugador33','demo.jugador33@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(42,'DemoJugador34','demo.jugador34@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(43,'DemoJugador35','demo.jugador35@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(44,'DemoJugador36','demo.jugador36@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02'),(45,'DemoJugador37','demo.jugador37@arenagg.test','$2b$10$2WQjrHfjyv29ngVH2zknkePLd/ss.hSmeXxj6WRhb/sFYXOmpaHpC',1,NULL,NULL,0,1,'2026-12-17 12:56:02','2026-12-17 12:56:02');
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 13:09:12
