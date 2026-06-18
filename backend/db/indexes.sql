-- ============================================================================
-- ViniTools ERP - Índices de Rendimiento
-- Base de Datos: PostgreSQL 15+
-- Autor: Antigravity AI
-- Fecha: 2026-06-18
-- ============================================================================

-- ============================================================================
-- 1. LIMPIEZA DE ÍNDICES EXISTENTES
-- ============================================================================

DROP INDEX IF EXISTS idx_producto_nombre;
DROP INDEX IF EXISTS idx_venta_cliente;
DROP INDEX IF EXISTS idx_venta_usuario;
DROP INDEX IF EXISTS idx_venta_fecha;
DROP INDEX IF EXISTS idx_mov_inv_producto;
DROP INDEX IF EXISTS idx_mov_inv_fecha;

-- ============================================================================
-- 2. CREACIÓN DE ÍNDICES DE RENDIMIENTO
-- ============================================================================

-- Índice principal para búsquedas rápidas de productos por su nombre
CREATE INDEX idx_producto_nombre ON producto(nombre);

-- Índices adicionales para optimizar consultas de ventas (filtros por cliente, cajero y fecha)
CREATE INDEX idx_venta_cliente ON venta(id_cliente);
CREATE INDEX idx_venta_usuario ON venta(id_usuario);
CREATE INDEX idx_venta_fecha ON venta(fecha_hora);

-- Índices para optimizar el Kardex de inventarios (filtros por producto y rango de fechas)
CREATE INDEX idx_mov_inv_producto ON movimiento_inventario(id_producto);
CREATE INDEX idx_mov_inv_fecha ON movimiento_inventario(fecha_hora);
