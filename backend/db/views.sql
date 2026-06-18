-- ============================================================================
-- ViniTools ERP - Vistas de Base de Datos
-- Base de Datos: PostgreSQL 15+
-- Autor: Antigravity AI
-- Fecha: 2026-06-18
-- ============================================================================

-- ============================================================================
-- 1. LIMPIEZA DE VISTAS EXISTENTES
-- ============================================================================

DROP VIEW IF EXISTS vw_productos_bajo_stock CASCADE;
DROP VIEW IF EXISTS vw_resumen_ventas CASCADE;

-- ============================================================================
-- 2. VISTA: vw_productos_bajo_stock
-- Muestra productos activos con un stock crítico inferior a 10 unidades.
-- ============================================================================

CREATE OR REPLACE VIEW vw_productos_bajo_stock AS
SELECT 
    p.id_producto,
    p.nombre AS nombre_producto,
    c.nombre AS nombre_categoria,
    p.stock AS stock_actual,
    p.precio_venta,
    p.estado
FROM producto p
INNER JOIN categoria c ON p.id_categoria = c.id_categoria
WHERE p.estado = TRUE
  AND p.stock < 10
ORDER BY p.stock ASC;

-- ============================================================================
-- 3. VISTA: vw_resumen_ventas
-- Muestra un resumen general de las ventas realizadas con información del cliente y vendedor.
-- ============================================================================

CREATE OR REPLACE VIEW vw_resumen_ventas AS
SELECT 
    v.id_venta,
    v.fecha_hora,
    v.id_cliente,
    COALESCE(cl.nombre, 'Cliente Anónimo') AS nombre_cliente,
    v.id_usuario,
    u.nombre AS nombre_vendedor,
    v.subtotal,
    v.impuesto,
    v.descuento,
    v.total,
    v.metodo_pago,
    v.estado
FROM venta v
INNER JOIN usuario u ON v.id_usuario = u.id_usuario
LEFT JOIN cliente cl ON v.id_cliente = cl.id_cliente
ORDER BY v.fecha_hora DESC;
