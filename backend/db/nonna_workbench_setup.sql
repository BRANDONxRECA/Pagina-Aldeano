-- =====================================================================
-- La Nonna — instalación completa para MySQL Workbench (MySQL 8.0.16 o superior)
-- Ejecutar con: File > Open SQL Script > rayo (Execute) o Ctrl+Shift+Enter
--
-- ANTES DE EJECUTAR: NO edites este archivo. Genera la versión con contraseñas fuertes:
--   python scripts/prepare_db.py      -> db/generated/setup.sql (fuera de git)
-- y ejecuta ESE archivo en Workbench. Este archivo del repositorio solo tiene marcadores CAMBIAR_*.
-- ADVERTENCIA: este script BORRA y vuelve a crear las 5 bases nonna_*.
-- =====================================================================

DROP DATABASE IF EXISTS nonna_auth;
DROP DATABASE IF EXISTS nonna_clients;
DROP DATABASE IF EXISTS nonna_inventory;
DROP DATABASE IF EXISTS nonna_orders;
DROP DATABASE IF EXISTS nonna_payments;

CREATE DATABASE nonna_auth      CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE nonna_clients   CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE nonna_inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE nonna_orders    CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE nonna_payments  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- Un usuario por servicio, con permisos solo sobre su base.
-- Sin DELETE en auth, clients, orders y payments: se conserva el historial.
DROP USER IF EXISTS 'svc_auth'@'localhost';
DROP USER IF EXISTS 'svc_clients'@'localhost';
DROP USER IF EXISTS 'svc_inventory'@'localhost';
DROP USER IF EXISTS 'svc_orders'@'localhost';
DROP USER IF EXISTS 'svc_payments'@'localhost';

CREATE USER 'svc_auth'@'localhost'      IDENTIFIED BY 'CAMBIAR_AUTH';
CREATE USER 'svc_clients'@'localhost'   IDENTIFIED BY 'CAMBIAR_CLIENTS';
CREATE USER 'svc_inventory'@'localhost' IDENTIFIED BY 'CAMBIAR_INVENTORY';
CREATE USER 'svc_orders'@'localhost'    IDENTIFIED BY 'CAMBIAR_ORDERS';
CREATE USER 'svc_payments'@'localhost'  IDENTIFIED BY 'CAMBIAR_PAYMENTS';

GRANT SELECT, INSERT, UPDATE         ON nonna_auth.*      TO 'svc_auth'@'localhost';
GRANT SELECT, INSERT, UPDATE         ON nonna_clients.*   TO 'svc_clients'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON nonna_inventory.* TO 'svc_inventory'@'localhost';
GRANT SELECT, INSERT, UPDATE         ON nonna_orders.*    TO 'svc_orders'@'localhost';
GRANT SELECT, INSERT, UPDATE         ON nonna_payments.*  TO 'svc_payments'@'localhost';
FLUSH PRIVILEGES;


-- ---------- 01-auth.sql ----------
-- Autoridad: Auth Service. Credenciales y sesiones. Ningún otro servicio lee esta base.
USE nonna_auth;

CREATE TABLE users (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email            VARCHAR(190) NOT NULL,
  password_hash    VARCHAR(255) NOT NULL COMMENT 'bcrypt/argon2 con sal; nunca reversible',
  role             ENUM('CLIENTE','TRABAJADOR','ADMIN') NOT NULL DEFAULT 'CLIENTE',
  active           TINYINT(1) NOT NULL DEFAULT 1,
  failed_attempts  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until     DATETIME NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- Se guarda solo el hash del refresh token; permite revocar sesiones.
CREATE TABLE refresh_tokens (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  token_hash  CHAR(64) NOT NULL COMMENT 'SHA-256 del token',
  expires_at  DATETIME NOT NULL,
  revoked_at  DATETIME NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_refresh_hash (token_hash),
  KEY idx_refresh_user (user_id),
  CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- Perfil del personal (trabajadores y administradores). Cada perfil pertenece a un usuario con rol TRABAJADOR o ADMIN.
-- Los clientes NO van aquí: su perfil vive en nonna_clients.
CREATE TABLE staff_profiles (
  user_id     BIGINT UNSIGNED NOT NULL,
  first_name  VARCHAR(80) NOT NULL,
  last_name   VARCHAR(80) NOT NULL,
  position    VARCHAR(60) NOT NULL COMMENT 'cargo, ej. Cocina, Despacho, Administración',
  hired_at    DATE NOT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_staff_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- ---------- 02-clients.sql ----------
-- Autoridad: clients. Perfil y direcciones (datos personales, clasificación: RESTRINGIDO).
USE nonna_clients;

CREATE TABLE clients (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  auth_user_id  BIGINT UNSIGNED NOT NULL COMMENT 'referencia lógica a nonna_auth.users (sin FK entre servicios)',
  run           VARCHAR(12) NULL,
  first_name    VARCHAR(80) NOT NULL,
  last_name     VARCHAR(80) NOT NULL,
  email         VARCHAR(190) NOT NULL,
  phone         VARCHAR(20) NULL,
  notify_email  TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at    DATETIME NULL COMMENT 'baja lógica',
  PRIMARY KEY (id),
  UNIQUE KEY uq_clients_auth_user (auth_user_id),
  UNIQUE KEY uq_clients_email (email),
  UNIQUE KEY uq_clients_run (run)
) ENGINE=InnoDB;

-- Un cliente tiene 0..* direcciones; cada dirección pertenece a un solo cliente.
CREATE TABLE addresses (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  client_id   BIGINT UNSIGNED NOT NULL,
  street      VARCHAR(160) NOT NULL,
  commune     VARCHAR(80) NOT NULL,
  reference   VARCHAR(160) NULL,
  is_default  TINYINT(1) NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_addresses_client (client_id),
  CONSTRAINT fk_addresses_client FOREIGN KEY (client_id) REFERENCES clients(id)
) ENGINE=InnoDB;

-- Reseñas públicas: un cliente tiene 0..1 reseña y puede modificarla.
-- Regla: solo puede publicar quien tenga al menos un pedido exitoso (clients lo consulta a orders).
CREATE TABLE reviews (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  client_id   BIGINT UNSIGNED NOT NULL,
  rating      TINYINT UNSIGNED NOT NULL,
  comment     VARCHAR(500) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reviews_client (client_id),
  CONSTRAINT fk_reviews_client FOREIGN KEY (client_id) REFERENCES clients(id),
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

-- ---------- 03-inventory.sql ----------
-- Autoridad: inventory. Catálogo (público), stock y reservas.
USE nonna_inventory;

CREATE TABLE categories (
  id    SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name  VARCHAR(60) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name)
) ENGINE=InnoDB;

CREATE TABLE products (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id  SMALLINT UNSIGNED NOT NULL,
  sku          VARCHAR(30) NOT NULL,
  name         VARCHAR(120) NOT NULL,
  description  VARCHAR(255) NOT NULL,
  image        VARCHAR(120) NULL COMMENT 'archivo en frontend/imagenes (dato público)',
  price_clp    INT UNSIGNED NOT NULL COMMENT 'el precio oficial vive solo aquí',
  active       TINYINT(1) NOT NULL DEFAULT 1,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_sku (sku),
  KEY idx_products_category (category_id),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT chk_products_price CHECK (price_clp > 0)
) ENGINE=InnoDB;

-- Un producto tiene exactamente un registro de stock.
CREATE TABLE stock (
  product_id          BIGINT UNSIGNED NOT NULL,
  quantity_available  INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'unidades libres (ya descontadas las reservas activas)',
  quantity_reserved   INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id),
  CONSTRAINT fk_stock_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

-- Reserva por pedido y producto; expira si el pago no llega (recuperación de stock).
CREATE TABLE stock_reservations (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id    BIGINT UNSIGNED NOT NULL COMMENT 'referencia lógica a nonna_orders.orders',
  product_id  BIGINT UNSIGNED NOT NULL,
  quantity    INT UNSIGNED NOT NULL,
  status      ENUM('ACTIVA','CONFIRMADA','LIBERADA','EXPIRADA') NOT NULL DEFAULT 'ACTIVA',
  expires_at  DATETIME NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reservation_order_product (order_id, product_id),
  KEY idx_reservation_expiry (status, expires_at),
  CONSTRAINT fk_reservation_product FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT chk_reservation_qty CHECK (quantity > 0)
) ENGINE=InnoDB;

-- Vista del catálogo: producto + categoría + precio + disponibilidad en una sola consulta.
CREATE VIEW v_catalog AS
SELECT p.id, p.sku, p.name, p.description, p.image, c.name AS category, p.price_clp,
       s.quantity_available,
       (s.quantity_available > 0) AS available
FROM products p
JOIN categories c ON c.id = p.category_id
JOIN stock s ON s.product_id = p.id
WHERE p.active = 1;

-- ---------- 04-orders.sql ----------
-- Autoridad: orders. Pedidos y ciclo de vida. Es el único que decide el estado oficial del pedido.
USE nonna_orders;

CREATE TABLE orders (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_code          VARCHAR(12) NOT NULL COMMENT 'código visible, ej. P-1042',
  client_id           BIGINT UNSIGNED NOT NULL COMMENT 'referencia lógica a nonna_clients.clients',
  status              ENUM('PENDIENTE_PAGO','PAGADO','PREPARANDO','LISTO','ENTREGADO','ANULADO') NOT NULL DEFAULT 'PENDIENTE_PAGO',
  delivery_type       ENUM('DESPACHO','RETIRO') NOT NULL,
  delivery_address    VARCHAR(255) NULL COMMENT 'copia de la dirección al momento de comprar; solo para DESPACHO',
  subtotal_clp        INT UNSIGNED NOT NULL,
  delivery_fee_clp    INT UNSIGNED NOT NULL DEFAULT 0,
  total_clp           INT UNSIGNED NOT NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_code (order_code),
  KEY idx_orders_client (client_id, created_at),
  KEY idx_orders_status (status),
  CONSTRAINT chk_orders_total CHECK (total_clp = subtotal_clp + delivery_fee_clp)
) ENGINE=InnoDB;

-- Un pedido confirmado tiene 1..* ítems. Se guardan nombre y precio al momento de la compra,
-- así el historial no cambia si el producto se modifica o se desactiva.
CREATE TABLE order_items (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id              BIGINT UNSIGNED NOT NULL,
  product_id            BIGINT UNSIGNED NOT NULL COMMENT 'referencia lógica a nonna_inventory.products',
  product_name          VARCHAR(120) NOT NULL,
  unit_price_clp        INT UNSIGNED NOT NULL,
  quantity              INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_items_order (order_id),
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id),
  CONSTRAINT chk_items_qty CHECK (quantity > 0)
) ENGINE=InnoDB;

-- Bitácora de transiciones: quién cambió qué y cuándo. Nada se borra.
CREATE TABLE order_status_history (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id     BIGINT UNSIGNED NOT NULL,
  from_status  VARCHAR(20) NULL,
  to_status    VARCHAR(20) NOT NULL,
  changed_by   VARCHAR(60) NOT NULL COMMENT 'identidad: usuario trabajador o servicio (ej. svc-payments)',
  changed_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_history_order (order_id),
  CONSTRAINT fk_history_order FOREIGN KEY (order_id) REFERENCES orders(id)
) ENGINE=InnoDB;

-- Pedidos activos: lo que el panel de trabajadores necesita ver (no incluye entregados ni anulados).
CREATE VIEW v_active_orders AS
SELECT o.id, o.order_code, o.client_id, o.status, o.delivery_type, o.total_clp, o.created_at
FROM orders o
WHERE o.status IN ('PENDIENTE_PAGO','PAGADO','PREPARANDO','LISTO');

-- ---------- 05-payments.sql ----------
-- Autoridad: payments. Intentos de pago, avisos del proveedor y comprobantes.
USE nonna_payments;

CREATE TABLE payments (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id          BIGINT UNSIGNED NOT NULL COMMENT 'referencia lógica a nonna_orders.orders',
  client_id         BIGINT UNSIGNED NOT NULL,
  amount_clp        INT UNSIGNED NOT NULL COMMENT 'monto confirmado por orders, nunca por el navegador',
  method            ENUM('WEBPAY','TRANSFERENCIA','EFECTIVO') NOT NULL,
  provider          VARCHAR(30) NOT NULL DEFAULT 'WEBPAY_TEST',
  provider_token    VARCHAR(120) NULL COMMENT 'token de transacción del proveedor (no es la clave del comercio)',
  status            ENUM('INICIADO','AUTORIZADO','RECHAZADO','EXPIRADO') NOT NULL DEFAULT 'INICIADO',
  idempotency_key   VARCHAR(64) NOT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_idempotency (idempotency_key),
  KEY idx_payments_order (order_id),
  CONSTRAINT chk_payments_amount CHECK (amount_clp > 0)
) ENGINE=InnoDB;

-- Cada aviso del proveedor se registra una sola vez: evita procesar dos veces la misma notificación.
CREATE TABLE payment_events (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id         BIGINT UNSIGNED NOT NULL,
  provider_event_id  VARCHAR(120) NOT NULL,
  signature_valid    TINYINT(1) NOT NULL,
  payload_sha256     CHAR(64) NOT NULL COMMENT 'huella del aviso; no se guardan datos de tarjeta',
  received_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_event_provider (provider_event_id),
  KEY idx_events_payment (payment_id),
  CONSTRAINT fk_events_payment FOREIGN KEY (payment_id) REFERENCES payments(id)
) ENGINE=InnoDB;

-- Boleta: un pago autorizado genera como máximo una.
CREATE TABLE receipts (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id      BIGINT UNSIGNED NOT NULL,
  receipt_number  VARCHAR(20) NOT NULL,
  issued_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_receipts_payment (payment_id),
  UNIQUE KEY uq_receipts_number (receipt_number),
  CONSTRAINT fk_receipts_payment FOREIGN KEY (payment_id) REFERENCES payments(id)
) ENGINE=InnoDB;

-- ---------- 90-seed.sql ----------
-- Datos de prueba FICTICIOS. Contraseñas de prueba: ver README (no usar en producción).

-- ============ AUTH ============
USE nonna_auth;
INSERT INTO users (id, email, password_hash, role) VALUES
 (1, 'javiera@example.cl',   '$2b$12$fmtpUmIBVOePAT3PVCFJDuzr9sU4KnflEW46v4eKa3f.3nVIT0X4S', 'CLIENTE'),
 (2, 'matias@example.cl',    '$2b$12$fmtpUmIBVOePAT3PVCFJDuzr9sU4KnflEW46v4eKa3f.3nVIT0X4S', 'CLIENTE'),
 (3, 'cocina@lanonna.test',  '$2b$12$rHbdiQpquPbKfqVVVc4CyeDl1vwE3PS7J9vJIzrQat/K4D8cvMGV6', 'TRABAJADOR'),
 (4, 'admin@lanonna.test',   '$2b$12$mB4CRFYp1hvz3rpbAjLc..34mNI41pRvxNFCE8c.fsse.NgnuZ0zq', 'ADMIN');

INSERT INTO staff_profiles (user_id, first_name, last_name, position, hired_at) VALUES
 (3, 'Carla',  'Soto',   'Cocina',         '2024-03-01'),
 (4, 'Andrés', 'Muñoz',  'Administración', '2022-01-10');

-- ============ CLIENTS ============
USE nonna_clients;
INSERT INTO clients (id, auth_user_id, run, first_name, last_name, email, phone) VALUES
 (1, 1, '11111111-1', 'Javiera', 'Rojas',  'javiera@example.cl', '+56911111111'),
 (2, 2, '22222222-2', 'Matías',  'Pérez',  'matias@example.cl',  '+56922222222');
INSERT INTO addresses (client_id, street, commune, reference, is_default) VALUES
 (1, 'Calle Ficticia 123', 'Maipú', 'Casa azul', 1),
 (2, 'Pasaje Ejemplo 456', 'Maipú', NULL, 1);

-- ============ INVENTORY ============
-- Carta real del restaurante (la misma del frontend). Canelones queda sin stock para mostrar "Sin stock".
USE nonna_inventory;
INSERT INTO categories (id, name) VALUES (1,'Pastas'),(2,'Pizzas y especiales'),(3,'Entradas y bebidas');
INSERT INTO products (id, category_id, sku, name, description, image, price_clp) VALUES
 (1,1,'PAS-SPAG','Spaghetti Bolognesa','Salsa de tomate y carne cocinada a fuego lento.','fideos con salsa.jpg',7500),
 (2,1,'PAS-FETT','Fettuccine Alfredo','Crema, mantequilla y parmesano.','fettuccine.jpg',7900),
 (3,1,'PAS-RAVI','Ravioles de Ricotta','Rellenos de ricotta y espinaca, salsa pomodoro.','ravioles.jpg',8200),
 (4,1,'PAS-LASA','Lasaña de Carne','Ragú de vacuno y bechamel casera.','lasana.jpg',8500),
 (5,1,'PAS-NOQU','Ñoquis al Pesto','Pesto de albahaca y piñones.','ñoquis.jpg',7800),
 (6,1,'PAS-CANE','Canelones de Espinaca','Espinaca, ricotta y salsa blanca gratinada.','canoles.jpg',8100),
 (7,1,'PAS-ALBO','Fideos con Albóndigas','Albóndigas caseras en salsa pomodoro.','albondigas.jpg',8400),
 (8,3,'ENT-BRUS','Bruschetta Clásica','Pan tostado, tomate, albahaca y aceite de oliva.','bruschetta.jpg',4900),
 (9,2,'PIZ-MARG','Pizza Margarita','Tomate, mozzarella y albahaca fresca.','p_margarita.jpg',9500),
 (10,2,'PIZ-4QUE','Pizza Cuatro Quesos','Mozzarella, gorgonzola, parmesano y provolone.','p_cuatro_q.jpg',10900),
 (11,2,'PIZ-PEPP','Pizza Pepperoni','Mozzarella y pepperoni.','p_pepperoni.jpg',10200),
 (12,2,'PIZ-CALZ','Calzone Relleno','Jamón, mozzarella y ricotta.','calzone_relleno.jpg',11500),
 (13,3,'BEB-LATA','Bebida en lata','350 ml, sabores variados.',NULL,1500);
INSERT INTO stock (product_id, quantity_available, quantity_reserved) VALUES
 (1,30,0),(2,25,0),(3,25,0),(4,20,0),(5,25,0),(6,0,0),(7,30,0),(8,35,0),(9,20,0),(10,20,0),(11,20,0),(12,15,0),(13,50,0);

-- ============ ORDERS ============
USE nonna_orders;
INSERT INTO orders (id, order_code, client_id, status, delivery_type, delivery_address, subtotal_clp, delivery_fee_clp, total_clp, created_at) VALUES
 (1,'P-1042',1,'ENTREGADO'  ,'DESPACHO','Calle Ficticia 123, Maipú',23500,0,23500,'2026-09-02 13:10:00'),
 (2,'P-1058',1,'ENTREGADO'  ,'RETIRO'  ,NULL,                       16400,0,16400,'2026-09-10 20:05:00'),
 (3,'P-1093',2,'PREPARANDO' ,'DESPACHO','Pasaje Ejemplo 456, Maipú',14400,0,14400,'2026-09-15 19:40:00'),
 (4,'P-1094',2,'LISTO'      ,'RETIRO'  ,NULL,                       10900,0,10900,'2026-09-14 12:30:00');
INSERT INTO order_items (order_id, product_id, product_name, unit_price_clp, quantity) VALUES
 (1,4,'Lasaña de Carne',8500,1),
 (1,1,'Spaghetti Bolognesa',7500,2),
 (2,3,'Ravioles de Ricotta',8200,2),
 (3,9,'Pizza Margarita',9500,1),
 (3,8,'Bruschetta Clásica',4900,1),
 (4,10,'Pizza Cuatro Quesos',10900,1);
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by) VALUES
 (1,NULL,'PENDIENTE_PAGO','javiera@example.cl'),(1,'PENDIENTE_PAGO','PAGADO','svc-payments'),(1,'PAGADO','ENTREGADO','cocina@lanonna.test'),
 (2,NULL,'PENDIENTE_PAGO','javiera@example.cl'),(2,'PENDIENTE_PAGO','PAGADO','svc-payments'),(2,'PAGADO','ENTREGADO','cocina@lanonna.test'),
 (3,NULL,'PENDIENTE_PAGO','matias@example.cl'), (3,'PENDIENTE_PAGO','PAGADO','svc-payments'),(3,'PAGADO','PREPARANDO','cocina@lanonna.test'),
 (4,NULL,'PENDIENTE_PAGO','matias@example.cl'), (4,'PENDIENTE_PAGO','PAGADO','svc-payments'),(4,'PAGADO','LISTO','cocina@lanonna.test');

-- ============ PAYMENTS ============
USE nonna_payments;
INSERT INTO payments (id, order_id, client_id, amount_clp, method, provider_token, status, idempotency_key) VALUES
 (1,1,1,23500,'WEBPAY','tok_test_0001','AUTORIZADO','seed-pay-0001'),
 (2,2,1,16400,'WEBPAY','tok_test_0002','AUTORIZADO','seed-pay-0002'),
 (3,3,2,14400,'WEBPAY','tok_test_0003','AUTORIZADO','seed-pay-0003'),
 (4,4,2,10900,'WEBPAY','tok_test_0004','AUTORIZADO','seed-pay-0004');
INSERT INTO payment_events (payment_id, provider_event_id, signature_valid, payload_sha256) VALUES
 (1,'evt_test_0001',1,SHA2('seed-1',256)),(2,'evt_test_0002',1,SHA2('seed-2',256)),
 (3,'evt_test_0003',1,SHA2('seed-3',256)),(4,'evt_test_0004',1,SHA2('seed-4',256));
INSERT INTO receipts (payment_id, receipt_number) VALUES (1,'B-000001'),(2,'B-000002'),(3,'B-000003'),(4,'B-000004');

-- ============ RESEÑAS ============
USE nonna_clients;
INSERT INTO reviews (client_id, rating, comment) VALUES
 (1, 5, 'La pasta fresca casera es simplemente de otro nivel. ¡Totalmente recomendado!'),
 (2, 4, 'Excelente relación precio-calidad. La pizza llega bien caliente y la atención es rápida.');
