-- ============================================================================
-- ViniTools ERP - Datos de Semilla (Seeds)
-- Base de Datos: PostgreSQL 15+
-- Autor: Antigravity AI
-- Fecha: 2026-06-18
-- ============================================================================

-- Limpiar tablas en orden inverso de dependencias para evitar conflictos de claves foráneas
TRUNCATE TABLE rol_permisos CASCADE;
TRUNCATE TABLE usuario CASCADE;
TRUNCATE TABLE permisos CASCADE;
TRUNCATE TABLE rol CASCADE;
TRUNCATE TABLE producto CASCADE;
TRUNCATE TABLE categoria CASCADE;
TRUNCATE TABLE cliente CASCADE;
TRUNCATE TABLE proveedor CASCADE;

-- ============================================================================
-- 1. POBLAR TABLA: rol
-- ============================================================================
INSERT INTO rol (id_rol, nombre_rol, descripcion) VALUES
(1, 'Administrador', 'Acceso total al sistema y configuración'),
(2, 'Cajero', 'Registro de ventas y gestión de clientes en el punto de venta'),
(3, 'Almacenero', 'Gestión de productos, categorías, inventario y recepción de compras');

-- Ajustar secuencia del id_rol
ALTER SEQUENCE rol_id_rol_seq RESTART WITH 4;

-- ============================================================================
-- 2. POBLAR TABLA: permisos
-- ============================================================================
INSERT INTO permisos (id_permiso, nombre, descripcion, estado) VALUES
(1, 'Gestionar Usuarios', 'Crear, editar, activar y desactivar usuarios del sistema', TRUE),
(2, 'Gestionar Productos', 'Administrar el catálogo de productos', TRUE),
(3, 'Gestionar Categorias', 'Administrar categorías de productos', TRUE),
(4, 'Gestionar Clientes', 'Administrar clientes de la ferretería', TRUE),
(5, 'Gestionar Proveedores', 'Administrar proveedores comerciales', TRUE),
(6, 'Gestionar Compras', 'Registrar compras y órdenes de abastecimiento', TRUE),
(7, 'Gestionar Ventas', 'Registrar ventas en el punto de venta', TRUE),
(8, 'Gestionar Inventario', 'Controlar stock y registrar movimientos manuales', TRUE),
(9, 'Ver Dashboard', 'Visualizar KPIs y estadísticas de negocio', TRUE),
(10, 'Ver Reportes', 'Generar y exportar reportes de gestión', TRUE);

-- Ajustar secuencia del id_permiso
ALTER SEQUENCE permisos_id_permiso_seq RESTART WITH 11;

-- ============================================================================
-- 3. POBLAR TABLA: rol_permisos
-- ============================================================================
-- Administrador (id_rol = 1) tiene todos los permisos
INSERT INTO rol_permisos (id_rol, id_permiso) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9), (1, 10);

-- Cajero (id_rol = 2) tiene permisos de ventas y clientes
INSERT INTO rol_permisos (id_rol, id_permiso) VALUES
(2, 4), (2, 7), (2, 9);

-- Almacenero (id_rol = 3) tiene permisos de inventario, productos y compras
INSERT INTO rol_permisos (id_rol, id_permiso) VALUES
(3, 2), (3, 3), (3, 5), (3, 6), (3, 8), (3, 9);

-- ============================================================================
-- 4. POBLAR TABLA: usuario (Contraseñas cifradas con bcrypt para 'password123')
-- Hash utilizado: $2b$10$Y58o5wVbZk2s115W2R0nOeh7r09B4E3N94o9rR9qR3wE8e3N94o9r
-- ============================================================================
INSERT INTO usuario (id_usuario, id_rol, nombre, username, password, estado) VALUES
(1, 1, 'Sergio Andrés Álvarez', 'admin', '$2b$10$Y58o5wVbZk2s115W2R0nOeh7r09B4E3N94o9rR9qR3wE8e3N94o9r', TRUE),
(2, 2, 'Vinicius Montibeller', 'cajero1', '$2b$10$Y58o5wVbZk2s115W2R0nOeh7r09B4E3N94o9rR9qR3wE8e3N94o9r', TRUE),
(3, 2, 'Eduardo Ribera Coimbra', 'cajero2', '$2b$10$Y58o5wVbZk2s115W2R0nOeh7r09B4E3N94o9rR9qR3wE8e3N94o9r', TRUE),
(4, 3, 'Carlos Mendoza Rojas', 'almacen', '$2b$10$Y58o5wVbZk2s115W2R0nOeh7r09B4E3N94o9rR9qR3wE8e3N94o9r', TRUE);

-- Ajustar secuencia del id_usuario
ALTER SEQUENCE usuario_id_usuario_seq RESTART WITH 5;

-- ============================================================================
-- 5. POBLAR TABLA: categoria
-- ============================================================================
INSERT INTO categoria (id_categoria, nombre, descripcion, estado) VALUES
(1, 'Herramientas Manuales', 'Herramientas de uso manual sin motor para carpintería, mecánica y construcción', TRUE),
(2, 'Herramientas Eléctricas', 'Herramientas con motor eléctrico o batería para alto rendimiento', TRUE),
(3, 'Tornillería', 'Tornillos, pernos, tuercas, arandelas y clavos de diferentes medidas', TRUE),
(4, 'Pinturas', 'Pinturas látex, acrílicas, esmaltes, rodillos, brochas y diluyentes', TRUE),
(5, 'Electricidad', 'Cables, interruptores, tomacorrientes, focos LED y disyuntores', TRUE),
(6, 'Plomería', 'Tubos PVC, grifería, llaves de paso, pegamentos y accesorios de conexión', TRUE),
(7, 'Seguridad Industrial', 'Equipos de protección personal (EPP), guantes, cascos, botas y lentes de seguridad', TRUE),
(8, 'Construcción', 'Materiales de construcción básicos, cemento, yeso, espátulas y carretillas', TRUE);

-- Ajustar secuencia del id_categoria
ALTER SEQUENCE categoria_id_categoria_seq RESTART WITH 9;

-- ============================================================================
-- 6. POBLAR TABLA: producto
-- ============================================================================
INSERT INTO producto (id_producto, id_categoria, nombre, descripcion, precio_compra, precio_venta, stock, estado) VALUES
-- Categoría 1: Herramientas Manuales
(1, 1, 'Martillo de Uña 16 oz Truper', 'Martillo con mango de fibra de vidrio y cabeza de acero forjado', 8.50, 14.90, 50, TRUE),
(2, 1, 'Juego de Destornilladores Stanley 6 pzs', 'Juego de destornilladores planos y philips con mango ergonómico', 12.00, 19.90, 35, TRUE),
(3, 1, 'Flexómetro de 8 Metros Lufkin', 'Cinta métrica metálica de alta resistencia con freno y gancho triple', 6.00, 10.50, 45, TRUE),
(4, 1, 'Alicate Universal de 8 Pulgadas Knipex', 'Alicate de fuerza de cromo vanadio para corte y sujeción', 18.20, 29.90, 20, TRUE),

-- Categoría 2: Herramientas Eléctricas
(5, 2, 'Taladro Percutor Bosch 650W', 'Taladro profesional con mandril de 1/2 pulgada y velocidad variable', 45.00, 75.00, 15, TRUE),
(6, 2, 'Amoladora Angular DeWalt 800W', 'Amoladora para discos de 4-1/2 pulgadas con mango auxiliar', 38.00, 64.90, 18, TRUE),
(7, 2, 'Sierra Circular Makita 1800W', 'Sierra circular de mesa y mano con disco de 7-1/4 pulgadas', 85.00, 139.90, 10, TRUE),
(8, 2, 'Rotomartillo Inalámbrico Milwaukee 18V', 'Rotomartillo SDS Plus sin carbones con 2 baterías de litio', 180.00, 299.00, 8, TRUE),

-- Categoría 3: Tornillería
(9, 3, 'Tornillo Drywall 6x1 Pulgada (100 pzs)', 'Tornillos negros fosfatados para drywall y madera', 1.50, 3.50, 120, TRUE),
(10, 3, 'Clavo para Madera 2 Pulgadas (1 kg)', 'Clavos de acero pulido para encofrado y carpintería', 2.00, 4.00, 80, TRUE),
(11, 3, 'Perno Hexagonal G5 3/8x2 (50 pzs)', 'Pernos de acero grado 5 zincados con tuerca', 4.50, 8.90, 60, TRUE),
(12, 3, 'Taquete de Plástico 3/8 Pulgada (100 pzs)', 'Tarugo o taquete plástico para fijaciones en concreto', 1.00, 2.50, 200, TRUE),

-- Categoría 4: Pinturas
(13, 4, 'Pintura Látex Lavable Blanco Pato (1 Galón)', 'Pintura base agua para interiores de alto cubrimiento', 14.50, 24.90, 40, TRUE),
(14, 4, 'Esmalte Sintético Negro Brillante Coral (1 Galón)', 'Pintura anticorrosiva brillante para metal y madera', 18.00, 29.90, 25, TRUE),
(15, 4, 'Rodillo de Lana Profesional 9 Pulgadas', 'Rodillo antigota para aplicación de pinturas látex y acrílicas', 3.00, 5.50, 60, TRUE),
(16, 4, 'Thinner Acrílico Fama (1 Litro)', 'Diluyente de alta calidad para pinturas al duco y esmaltes', 2.50, 4.80, 50, TRUE),

-- Categoría 5: Electricidad
(17, 5, 'Cable Eléctrico THW Nro 12 Indeco (100 m)', 'Rollo de cable de cobre unipolar color rojo', 25.00, 42.00, 15, TRUE),
(18, 5, 'Interruptor Simple Tramontina', 'Interruptor empotrable blanco de alta duración de 10A', 1.20, 2.80, 90, TRUE),
(19, 5, 'Foco LED Philips 9W Luz Fría', 'Bombilla LED rosca E27 de bajo consumo energético', 0.90, 2.20, 150, TRUE),
(20, 5, 'Llave Termomagnética Bipolar 20A Schneider', 'Disyuntor de protección contra cortocircuitos y sobrecargas', 7.50, 13.90, 30, TRUE),

-- Categoría 6: Plomería
(21, 6, 'Tubo de PVC Sanitario 4 Pulgadas Plastigama', 'Tubo PVC de 3 metros para desagüe y ventilación', 5.50, 9.90, 30, TRUE),
(22, 6, 'Llave de Paso Esfera 1/2 Pulgada Dica', 'Válvula de bola de bronce con manija de acero', 3.20, 6.50, 40, TRUE),
(23, 6, 'Pegamento PVC Oatey 8 oz', 'Pegamento transparente para tuberías y conexiones de PVC', 3.80, 7.20, 45, TRUE),
(24, 6, 'Cinta Teflón 1/2 x 10 metros', 'Cinta selladora de roscas para conexiones de plomería', 0.20, 0.60, 300, TRUE),

-- Categoría 7: Seguridad Industrial
(25, 7, 'Casco de Seguridad de Polietileno MSA', 'Casco con suspensión de 4 puntos color amarillo dieléctrico', 4.50, 8.50, 50, TRUE),
(26, 7, 'Guantes de Cuero Badana para Chofer', 'Guantes de protección mecánica suaves y flexibles', 2.20, 4.90, 100, TRUE),
(27, 7, 'Lentes de Seguridad Antiempañantes 3M', 'Gafas de policarbonato con protección UV y recubrimiento resistente', 3.00, 5.90, 75, TRUE),

-- Categoría 8: Construcción
(28, 8, 'Cemento Portland Gris Tipo IP (50 kg)', 'Cemento para obras de hormigón estructural y albañilería', 6.00, 9.80, 200, TRUE),
(29, 8, 'Carretilla de Construcción 5.5 pies cúbicos Truper', 'Carretilla con llanta neumática y tolva metálica reforzada', 25.00, 44.90, 12, TRUE),
(30, 8, 'Espátula Metálica de 4 Pulgadas Bellota', 'Espátula de acero inoxidable para aplicar yeso y masilla', 2.80, 5.20, 40, TRUE);

-- Ajustar secuencia del id_producto
ALTER SEQUENCE producto_id_producto_seq RESTART WITH 31;

-- ============================================================================
-- 7. POBLAR TABLA: cliente
-- ============================================================================
INSERT INTO cliente (id_cliente, nombre, nit, telefono, correo, estado) VALUES
(1, 'Consumidor Final', '99001', '00000000', 'consumidor.final@vinitools.com', TRUE),
(2, 'Juan Pérez Gómez', '10203040', '71234567', 'juan.perez@gmail.com', TRUE),
(3, 'María Inés Suárez', '55443322', '76543210', 'maria.suarez@hotmail.com', TRUE),
(4, 'Carlos Fuentes Villarroel', '88776655', '60102030', 'carlos.fuentes@yahoo.com', TRUE),
(5, 'Constructora El Condor S.R.L.', '2211998877', '33445566', 'contacto@constructoraelcondor.com', TRUE),
(6, 'Ana Patricia Rojas', '33221100', '78901234', 'ana.rojas@outlook.com', TRUE),
(7, 'Ferretería La Rápida', '99887766', '33221144', 'pedidos@larapida.com.bo', TRUE),
(8, 'Roberto Cardona Ortiz', '44556677', '70717273', 'roberto.cardona@icloud.com', TRUE),
(9, 'Sofía Lorena Méndez', '77889900', '65051525', 'sofia.mendez@outlook.cl', TRUE),
(10, 'Luis Fernando Castro', '66554411', '72232425', 'luis.castro@gmail.com', TRUE),
(11, 'Servicios Integrales de Pintura', '3344889900', '34567890', 'admin@sipintura.net', TRUE),
(12, 'Patricia Andrea Peña', '11002233', '71112233', 'patricia.pena@live.com', TRUE),
(13, 'Jorge David Siles', '88992211', '79895929', 'jorge.siles@gmail.com', TRUE),
(14, 'Ingeniería y Diseños SRL', '5566778899', '39191919', 'proyectos@ingdiseños.com', TRUE),
(15, 'Elena Vásquez Murillo', '44991122', '76061626', 'elena.vasquez@gmail.com', TRUE);

-- Ajustar secuencia del id_cliente
ALTER SEQUENCE cliente_id_cliente_seq RESTART WITH 16;

-- ============================================================================
-- 8. POBLAR TABLA: proveedor
-- ============================================================================
INSERT INTO proveedor (id_proveedor, nombre, nit, nombre_comercial, direccion, telefono, correo, estado) VALUES
(1, 'Corporación Truper S.A. de C.V.', '100293021', 'Truper Bolivia', 'Parque Industrial PI-12, Santa Cruz', '3829100', 'ventas@truper.com.bo', TRUE),
(2, 'Robert Bosch S.A.', '883920192', 'Bosch Herramientas', 'Av. Cristo Redentor Nro 340, Santa Cruz', '3429300', 'contacto@bosch.com.bo', TRUE),
(3, 'Importaciones Ferreteras Stanley Ltda.', '554839201', 'Stanley Centromérica', 'Calle Murillo Nro 890, La Paz', '2241900', 'pedidos@stanley.com.bo', TRUE),
(4, 'Pinturas Monopol S.A.', '773940192', 'Monopol Bolivia', 'Av. Chacaltaya Nro 1021, La Paz', '2283900', 'ventas@monopol.com.bo', TRUE),
(5, 'Industria de Conductores Eléctricos S.A.', '449302910', 'Indeco S.A.', 'Av. Argentina Nro 1500, Santa Cruz', '3524900', 'ventas@indeco.com.bo', TRUE),
(6, 'Plásticos y Conexiones Plastigama S.A.', '663920192', 'Plastigama Tubos', 'Carretera al Norte Km 12, Santa Cruz', '3928100', 'distribucion@plastigama.com', TRUE),
(7, 'Fábrica de Cemento Warnes S.A.', '993820193', 'Soboce - Warnes', 'Carretera al Norte Km 25, Warnes', '3922300', 'ventas@soboce.com.bo', TRUE),
(8, 'DeWalt Tools Corporation SRL', '882039102', 'DeWalt Professional', 'Av. Bush 2do Anillo Nro 450, Santa Cruz', '3329100', 'soporte@dewalt.com.bo', TRUE),
(9, 'Schneider Electric Bolivia SRL', '334920193', 'Schneider Electric', 'Calle Jordan Nro 231, Cochabamba', '4429300', 'pedidos@schneider-electric.bo', TRUE),
(10, 'Equipos de Seguridad MSA Bolivia S.A.', '229382019', 'MSA Safety', 'Av. 26 de Febrero Nro 120, Santa Cruz', '3369100', 'ventas@msasafety.com.bo', TRUE);

-- Ajustar secuencia del id_proveedor
ALTER SEQUENCE proveedor_id_proveedor_seq RESTART WITH 11;
