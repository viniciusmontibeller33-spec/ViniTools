-- ============================================================================
-- ViniTools ERP - DDL de Base de Datos
-- Base de Datos: PostgreSQL 15+
-- Autor: Antigravity AI
-- Fecha: 2026-06-18
-- ============================================================================

-- ============================================================================
-- 1. LIMPIEZA DE TABLAS EXISTENTES (Orden inverso de dependencias)
-- ============================================================================

DROP TABLE IF EXISTS auditoria CASCADE;
DROP TABLE IF EXISTS movimiento_inventario CASCADE;
DROP TABLE IF EXISTS detalle_compra CASCADE;
DROP TABLE IF EXISTS compra CASCADE;
DROP TABLE IF EXISTS detalle_venta CASCADE;
DROP TABLE IF EXISTS venta CASCADE;
DROP TABLE IF EXISTS proveedor CASCADE;
DROP TABLE IF EXISTS cliente CASCADE;
DROP TABLE IF EXISTS producto CASCADE;
DROP TABLE IF EXISTS categoria CASCADE;
DROP TABLE IF EXISTS usuario CASCADE;
DROP TABLE IF EXISTS rol_permisos CASCADE;
DROP TABLE IF EXISTS permisos CASCADE;
DROP TABLE IF EXISTS rol CASCADE;

-- ============================================================================
-- 2. CREACIÓN DE TABLAS
-- ============================================================================

-- 2.1 Tabla: rol
CREATE TABLE rol (
    id_rol SERIAL PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
);

-- 2.2 Tabla: permisos
CREATE TABLE permisos (
    id_permiso SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2.3 Tabla: rol_permisos (Asociativa M:N entre rol y permisos)
CREATE TABLE rol_permisos (
    id_rol INTEGER NOT NULL,
    id_permiso INTEGER NOT NULL,
    CONSTRAINT pk_rol_permisos PRIMARY KEY (id_rol, id_permiso),
    CONSTRAINT fk_rol_permisos_rol FOREIGN KEY (id_rol) REFERENCES rol(id_rol) ON DELETE CASCADE,
    CONSTRAINT fk_rol_permisos_permiso FOREIGN KEY (id_permiso) REFERENCES permisos(id_permiso) ON DELETE CASCADE
);

-- 2.4 Tabla: usuario
CREATE TABLE usuario (
    id_usuario SERIAL PRIMARY KEY,
    id_rol INTEGER NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol(id_rol)
);

-- 2.5 Tabla: categoria
CREATE TABLE categoria (
    id_categoria SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255) NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2.6 Tabla: producto
CREATE TABLE producto (
    id_producto SERIAL PRIMARY KEY,
    id_categoria INTEGER NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion VARCHAR(255) NULL,
    precio_compra DECIMAL(10,2) NOT NULL CONSTRAINT chk_precio_compra CHECK (precio_compra >= 0),
    precio_venta DECIMAL(10,2) NOT NULL CONSTRAINT chk_precio_venta CHECK (precio_venta >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CONSTRAINT chk_stock CHECK (stock >= 0),
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_producto_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria)
);

-- 2.7 Tabla: cliente
CREATE TABLE cliente (
    id_cliente SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    nit VARCHAR(50) NOT NULL UNIQUE,
    telefono VARCHAR(20) NULL,
    correo VARCHAR(100) NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2.8 Tabla: proveedor
CREATE TABLE proveedor (
    id_proveedor SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    nit VARCHAR(50) NOT NULL UNIQUE,
    nombre_comercial VARCHAR(150) NULL,
    direccion VARCHAR(200) NULL,
    telefono VARCHAR(20) NULL,
    correo VARCHAR(100) NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2.9 Tabla: venta
CREATE TABLE venta (
    id_venta SERIAL PRIMARY KEY,
    id_cliente INTEGER NULL,
    id_usuario INTEGER NOT NULL,
    fecha_hora TIMESTAMP NOT NULL DEFAULT NOW(),
    subtotal DECIMAL(10,2) NOT NULL CONSTRAINT chk_venta_subtotal CHECK (subtotal >= 0),
    impuesto DECIMAL(10,2) NOT NULL CONSTRAINT chk_venta_impuesto CHECK (impuesto >= 0),
    descuento DECIMAL(10,2) NOT NULL DEFAULT 0.00 CONSTRAINT chk_venta_descuento CHECK (descuento >= 0),
    total DECIMAL(10,2) NOT NULL CONSTRAINT chk_venta_total CHECK (total >= 0),
    metodo_pago VARCHAR(50) NOT NULL CONSTRAINT chk_venta_metodo_pago CHECK (metodo_pago IN ('Efectivo', 'Tarjeta', 'Transferencia')),
    motivo_anulacion VARCHAR(255) NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'Cerrada' CONSTRAINT chk_venta_estado CHECK (estado IN ('Abierta', 'Cerrada', 'Anulada')),
    CONSTRAINT fk_venta_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
    CONSTRAINT fk_venta_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

-- 2.10 Tabla: detalle_venta
CREATE TABLE detalle_venta (
    id_detalle_venta SERIAL PRIMARY KEY,
    id_venta INTEGER NOT NULL,
    id_producto INTEGER NOT NULL,
    cantidad INTEGER NOT NULL CONSTRAINT chk_det_venta_cantidad CHECK (cantidad > 0),
    precio_unitario DECIMAL(10,2) NOT NULL CONSTRAINT chk_det_venta_precio CHECK (precio_unitario >= 0),
    descuento_linea DECIMAL(10,2) NOT NULL DEFAULT 0.00 CONSTRAINT chk_det_venta_descuento CHECK (descuento_linea >= 0),
    subtotal DECIMAL(10,2) NOT NULL CONSTRAINT chk_det_venta_subtotal CHECK (subtotal >= 0),
    CONSTRAINT fk_det_venta_venta FOREIGN KEY (id_venta) REFERENCES venta(id_venta) ON DELETE CASCADE,
    CONSTRAINT fk_det_venta_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
);

-- 2.11 Tabla: compra
CREATE TABLE compra (
    id_compra SERIAL PRIMARY KEY,
    id_proveedor INTEGER NOT NULL,
    id_usuario INTEGER NOT NULL,
    fecha_orden TIMESTAMP NOT NULL DEFAULT NOW(),
    fecha_recepcion TIMESTAMP NULL,
    total_orden DECIMAL(10,2) NOT NULL CONSTRAINT chk_compra_total CHECK (total_orden >= 0),
    estado VARCHAR(50) NOT NULL CONSTRAINT chk_compra_estado CHECK (estado IN ('Pendiente', 'Recibido', 'Recibido con discrepancias')),
    CONSTRAINT fk_compra_proveedor FOREIGN KEY (id_proveedor) REFERENCES proveedor(id_proveedor),
    CONSTRAINT fk_compra_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

-- 2.12 Tabla: detalle_compra
CREATE TABLE detalle_compra (
    id_detalle_compra SERIAL PRIMARY KEY,
    id_compra INTEGER NOT NULL,
    id_producto INTEGER NOT NULL,
    cantidad_pedida INTEGER NOT NULL CONSTRAINT chk_det_compra_cant_pedida CHECK (cantidad_pedida > 0),
    cantidad_recibida INTEGER NOT NULL DEFAULT 0 CONSTRAINT chk_det_compra_cant_recibida CHECK (cantidad_recibida >= 0),
    precio_costo DECIMAL(10,2) NOT NULL CONSTRAINT chk_det_compra_precio CHECK (precio_costo >= 0),
    subtotal DECIMAL(10,2) NOT NULL CONSTRAINT chk_det_compra_subtotal CHECK (subtotal >= 0),
    CONSTRAINT fk_det_compra_compra FOREIGN KEY (id_compra) REFERENCES compra(id_compra) ON DELETE CASCADE,
    CONSTRAINT fk_det_compra_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
);

-- 2.13 Tabla: movimiento_inventario (Kardex)
CREATE TABLE movimiento_inventario (
    id_movimiento SERIAL PRIMARY KEY,
    id_producto INTEGER NOT NULL,
    fecha_hora TIMESTAMP NOT NULL DEFAULT NOW(),
    tipo_movimiento VARCHAR(50) NOT NULL CONSTRAINT chk_mov_inv_tipo CHECK (tipo_movimiento IN ('Salida (Venta)', 'Entrada (Compra)', 'Entrada (Anulación)', 'Ajuste Manual')),
    cantidad INTEGER NOT NULL CONSTRAINT chk_mov_inv_cantidad CHECK (cantidad >= 0),
    stock_anterior INTEGER NOT NULL CONSTRAINT chk_mov_inv_stock_ant CHECK (stock_anterior >= 0),
    stock_nuevo INTEGER NOT NULL CONSTRAINT chk_mov_inv_stock_nue CHECK (stock_nuevo >= 0),
    observacion VARCHAR(255) NULL,
    id_usuario INTEGER NULL,
    CONSTRAINT fk_mov_inv_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    CONSTRAINT fk_mov_inv_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

-- 2.14 Tabla: auditoria
CREATE TABLE auditoria (
    id_auditoria SERIAL PRIMARY KEY,
    usuario VARCHAR(100) NOT NULL,
    accion VARCHAR(50) NOT NULL CONSTRAINT chk_auditoria_accion CHECK (accion IN ('Login', 'Creación', 'Modificación', 'Eliminación Lógica', 'Anulación')),
    tabla_afectada VARCHAR(50) NULL,
    fecha_hora TIMESTAMP NOT NULL DEFAULT NOW(),
    descripcion TEXT NULL
);
