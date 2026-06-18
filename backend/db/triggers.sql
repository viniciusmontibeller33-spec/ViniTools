-- ============================================================================
-- ViniTools ERP - Triggers y Funciones Asociadas
-- Base de Datos: PostgreSQL 15+
-- Autor: Antigravity AI
-- Fecha: 2026-06-18
-- ============================================================================

-- ============================================================================
-- 1. LIMPIEZA DE TRIGGERS Y FUNCIONES EXISTENTES
-- ============================================================================

DROP TRIGGER IF EXISTS tg_actualizar_stock ON detalle_venta;
DROP FUNCTION IF EXISTS fn_actualizar_stock_venta();

DROP TRIGGER IF EXISTS tg_actualizar_stock_compra ON detalle_compra;
DROP FUNCTION IF EXISTS fn_actualizar_stock_compra();

DROP TRIGGER IF EXISTS tg_anulacion_venta ON venta;
DROP FUNCTION IF EXISTS fn_anulacion_venta();

-- ============================================================================
-- 2. TRIGGER 1: tg_actualizar_stock (BEFORE INSERT ON detalle_venta)
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_actualizar_stock_venta()
RETURNS TRIGGER AS $$
DECLARE
    v_stock_anterior INTEGER;
    v_stock_nuevo    INTEGER;
    v_id_usuario     INTEGER;
BEGIN
    -- 1. Obtener stock actual del producto con bloqueo para concurrencia
    SELECT stock INTO v_stock_anterior 
    FROM producto 
    WHERE id_producto = NEW.id_producto 
    FOR UPDATE;

    -- 2. Verificar si existe stock suficiente
    IF v_stock_anterior < NEW.cantidad THEN
        -- 3. Si no existe stock suficiente, lanzar excepción
        RAISE EXCEPTION 'Stock insuficiente para el producto %', NEW.id_producto;
    END IF;

    -- 4. Si existe stock: actualizar producto.stock y calcular nuevo stock
    v_stock_nuevo := v_stock_anterior - NEW.cantidad;
    
    UPDATE producto 
    SET stock = v_stock_nuevo 
    WHERE id_producto = NEW.id_producto;

    -- Obtener el id_usuario asociado a la venta
    SELECT id_usuario INTO v_id_usuario 
    FROM venta 
    WHERE id_venta = NEW.id_venta;

    -- 5. Insertar registro en movimiento_inventario (Kardex)
    INSERT INTO movimiento_inventario (
        id_producto,
        fecha_hora,
        tipo_movimiento,
        cantidad,
        stock_anterior,
        stock_nuevo,
        observacion,
        id_usuario
    )
    VALUES (
        NEW.id_producto,
        NOW(),
        'Salida (Venta)',
        NEW.cantidad,
        v_stock_anterior,
        v_stock_nuevo,
        'Venta ID: ' || NEW.id_venta,
        v_id_usuario
    );

    -- 6. Retornar NEW
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_actualizar_stock
BEFORE INSERT ON detalle_venta
FOR EACH ROW
EXECUTE FUNCTION fn_actualizar_stock_venta();

-- ============================================================================
-- 3. TRIGGER 2: tg_actualizar_stock_compra (AFTER INSERT ON detalle_compra)
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_actualizar_stock_compra()
RETURNS TRIGGER AS $$
DECLARE
    v_stock_anterior INTEGER;
    v_stock_nuevo    INTEGER;
    v_id_usuario     INTEGER;
BEGIN
    -- 1. Obtener stock actual con bloqueo
    SELECT stock INTO v_stock_anterior 
    FROM producto 
    WHERE id_producto = NEW.id_producto 
    FOR UPDATE;

    -- 2. Incrementar stock usando cantidad_recibida
    v_stock_nuevo := v_stock_anterior + NEW.cantidad_recibida;

    -- 3. Actualizar producto.stock
    UPDATE producto 
    SET stock = v_stock_nuevo 
    WHERE id_producto = NEW.id_producto;

    -- Obtener el id_usuario asociado a la compra
    SELECT id_usuario INTO v_id_usuario 
    FROM compra 
    WHERE id_compra = NEW.id_compra;

    -- 4. Insertar movimiento en movimiento_inventario
    INSERT INTO movimiento_inventario (
        id_producto,
        fecha_hora,
        tipo_movimiento,
        cantidad,
        stock_anterior,
        stock_nuevo,
        observacion,
        id_usuario
    )
    VALUES (
        NEW.id_producto,
        NOW(),
        'Entrada (Compra)',
        NEW.cantidad_recibida,
        v_stock_anterior,
        v_stock_nuevo,
        'Compra ID: ' || NEW.id_compra,
        v_id_usuario
    );

    -- 5. Retornar NEW
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_actualizar_stock_compra
AFTER INSERT ON detalle_compra
FOR EACH ROW
EXECUTE FUNCTION fn_actualizar_stock_compra();

-- ============================================================================
-- 4. TRIGGER 3: tg_anulacion_venta (AFTER UPDATE ON venta)
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_anulacion_venta()
RETURNS TRIGGER AS $$
DECLARE
    v_detalle RECORD;
    v_stock_anterior INTEGER;
    v_stock_nuevo    INTEGER;
BEGIN
    -- Condición: OLD.estado <> 'Anulada' AND NEW.estado = 'Anulada'
    IF OLD.estado <> 'Anulada' AND NEW.estado = 'Anulada' THEN
        -- 1. Recorrer todos los registros de detalle_venta asociados a la venta
        FOR v_detalle IN 
            SELECT id_producto, cantidad 
            FROM detalle_venta 
            WHERE id_venta = NEW.id_venta
        LOOP
            -- 2. Por cada producto: obtener stock actual con bloqueo
            SELECT stock INTO v_stock_anterior 
            FROM producto 
            WHERE id_producto = v_detalle.id_producto 
            FOR UPDATE;

            -- Devolver cantidad vendida
            v_stock_nuevo := v_stock_anterior + v_detalle.cantidad;

            -- Actualizar producto.stock
            UPDATE producto 
            SET stock = v_stock_nuevo 
            WHERE id_producto = v_detalle.id_producto;

            -- 3. Registrar movimiento: tipo_movimiento = 'Entrada (Anulación)'
            -- 4. Insertar observacion: 'Anulación de venta ID X'
            INSERT INTO movimiento_inventario (
                id_producto,
                fecha_hora,
                tipo_movimiento,
                cantidad,
                stock_anterior,
                stock_nuevo,
                observacion,
                id_usuario
            )
            VALUES (
                v_detalle.id_producto,
                NOW(),
                'Entrada (Anulación)',
                v_detalle.cantidad,
                v_stock_anterior,
                v_stock_nuevo,
                'Anulación de venta ID ' || NEW.id_venta,
                NEW.id_usuario
            );
        END LOOP;
    END IF;

    -- 5. Retornar NEW
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_anulacion_venta
AFTER UPDATE ON venta
FOR EACH ROW
EXECUTE FUNCTION fn_anulacion_venta();
