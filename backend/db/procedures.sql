-- ============================================================================
-- ViniTools ERP - Procedimientos Almacenados
-- Base de Datos: PostgreSQL 15+
-- Autor: Antigravity AI
-- Fecha: 2026-06-18
-- ============================================================================

-- ============================================================================
-- 1. Procedimiento: sp_registrar_venta
-- Registra una venta completa, calcula montos y guarda el detalle.
-- Nota: La actualización de stock y Kardex es manejada por el trigger tg_actualizar_stock.
-- ============================================================================

CREATE OR REPLACE PROCEDURE sp_registrar_venta(
    p_id_cliente     INTEGER,
    p_id_usuario     INTEGER,
    p_metodo_pago    VARCHAR(50),
    p_descuento      DECIMAL(10,2),
    p_impuesto_pct   DECIMAL(5,2),
    p_detalles       JSON,
    INOUT p_id_venta INTEGER DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_subtotal       DECIMAL(10,2) := 0;
    v_impuesto       DECIMAL(10,2) := 0;
    v_total          DECIMAL(10,2) := 0;
    v_detalle        JSON;
    v_sub_linea      DECIMAL(10,2);
BEGIN
    -- Validar método de pago
    IF p_metodo_pago NOT IN ('Efectivo', 'Tarjeta', 'Transferencia') THEN
        RAISE EXCEPTION 'Método de pago no válido: %', p_metodo_pago;
    END IF;

    -- Validar usuario
    IF NOT EXISTS (SELECT 1 FROM usuario WHERE id_usuario = p_id_usuario AND estado = TRUE) THEN
        RAISE EXCEPTION 'El usuario con ID % no existe o está inactivo', p_id_usuario;
    END IF;

    -- Validar cliente (si es provisto)
    IF p_id_cliente IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cliente WHERE id_cliente = p_id_cliente AND estado = TRUE) THEN
        RAISE EXCEPTION 'El cliente con ID % no existe o está inactivo', p_id_cliente;
    END IF;

    -- Validar detalles no vacíos
    IF p_detalles IS NULL OR json_array_length(p_detalles) = 0 THEN
        RAISE EXCEPTION 'La venta debe contener al menos un detalle de producto';
    END IF;

    -- Validar existencia e inactividad de los productos en el detalle
    FOR v_detalle IN SELECT json_array_elements(p_detalles) LOOP
        IF NOT EXISTS (SELECT 1 FROM producto WHERE id_producto = (v_detalle->>'id_producto')::INTEGER AND estado = TRUE) THEN
            RAISE EXCEPTION 'El producto con ID % no existe o está inactivo', (v_detalle->>'id_producto')::INTEGER;
        END IF;
    END LOOP;

    -- Calcular subtotales
    FOR v_detalle IN SELECT json_array_elements(p_detalles) LOOP
        v_sub_linea := (v_detalle->>'cantidad')::INTEGER 
                     * (v_detalle->>'precio_unitario')::DECIMAL
                     - COALESCE((v_detalle->>'descuento_linea')::DECIMAL, 0);
        v_subtotal := v_subtotal + v_sub_linea;
    END LOOP;

    -- Calcular impuesto y total
    v_impuesto := v_subtotal * (p_impuesto_pct / 100);
    v_total    := (v_subtotal + v_impuesto) - COALESCE(p_descuento, 0);

    -- Insertar encabezado de venta
    INSERT INTO venta (id_cliente, id_usuario, subtotal, impuesto, descuento, total, metodo_pago, estado)
    VALUES (p_id_cliente, p_id_usuario, v_subtotal, v_impuesto, COALESCE(p_descuento, 0), v_total, p_metodo_pago, 'Cerrada')
    RETURNING id_venta INTO p_id_venta;

    -- Insertar líneas de detalle (Dispara tg_actualizar_stock)
    FOR v_detalle IN SELECT json_array_elements(p_detalles) LOOP
        INSERT INTO detalle_venta (id_venta, id_producto, cantidad, precio_unitario, descuento_linea, subtotal)
        VALUES (
            p_id_venta,
            (v_detalle->>'id_producto')::INTEGER,
            (v_detalle->>'cantidad')::INTEGER,
            (v_detalle->>'precio_unitario')::DECIMAL,
            COALESCE((v_detalle->>'descuento_linea')::DECIMAL, 0),
            ((v_detalle->>'cantidad')::INTEGER * (v_detalle->>'precio_unitario')::DECIMAL)
              - COALESCE((v_detalle->>'descuento_linea')::DECIMAL, 0)
        );
    END LOOP;

EXCEPTION
    WHEN OTHERS THEN
        -- PostgreSQL aborta la transacción y realiza rollback automáticamente al propagarse el error
        RAISE;
END;
$$;


-- ============================================================================
-- 2. Procedimiento: sp_registrar_compra
-- Registra una compra completa, calcula montos y guarda el detalle.
-- Nota: La actualización de stock y Kardex es manejada por el trigger tg_actualizar_stock_compra.
-- ============================================================================

CREATE OR REPLACE PROCEDURE sp_registrar_compra(
    p_id_proveedor   INTEGER,
    p_id_usuario     INTEGER,
    p_detalles       JSON,
    INOUT p_id_compra INTEGER DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_total_orden    DECIMAL(10,2) := 0;
    v_detalle        JSON;
    v_estado_compra  VARCHAR(50)  := 'Recibido';
BEGIN
    -- Validar usuario
    IF NOT EXISTS (SELECT 1 FROM usuario WHERE id_usuario = p_id_usuario AND estado = TRUE) THEN
        RAISE EXCEPTION 'El usuario con ID % no existe o está inactivo', p_id_usuario;
    END IF;

    -- Validar proveedor
    IF NOT EXISTS (SELECT 1 FROM proveedor WHERE id_proveedor = p_id_proveedor AND estado = TRUE) THEN
        RAISE EXCEPTION 'El proveedor con ID % no existe o está inactivo', p_id_proveedor;
    END IF;

    -- Validar detalles no vacíos
    IF p_detalles IS NULL OR json_array_length(p_detalles) = 0 THEN
        RAISE EXCEPTION 'La compra debe contener al menos un detalle de producto';
    END IF;

    -- Validar existencia e inactividad de los productos en el detalle
    FOR v_detalle IN SELECT json_array_elements(p_detalles) LOOP
        IF NOT EXISTS (SELECT 1 FROM producto WHERE id_producto = (v_detalle->>'id_producto')::INTEGER AND estado = TRUE) THEN
            RAISE EXCEPTION 'El producto con ID % no existe o está inactivo', (v_detalle->>'id_producto')::INTEGER;
        END IF;
    END LOOP;

    -- Calcular total y estado de la compra
    FOR v_detalle IN SELECT json_array_elements(p_detalles) LOOP
        v_total_orden := v_total_orden + 
            ((v_detalle->>'cantidad_recibida')::INTEGER * (v_detalle->>'precio_costo')::DECIMAL);
        
        IF (v_detalle->>'cantidad_pedida')::INTEGER != (v_detalle->>'cantidad_recibida')::INTEGER THEN
            v_estado_compra := 'Recibido con discrepancias';
        END IF;
    END LOOP;

    -- Insertar encabezado de compra
    INSERT INTO compra (id_proveedor, id_usuario, fecha_orden, fecha_recepcion, total_orden, estado)
    VALUES (p_id_proveedor, p_id_usuario, NOW(), NOW(), v_total_orden, v_estado_compra)
    RETURNING id_compra INTO p_id_compra;

    -- Insertar líneas de detalle (Dispara tg_actualizar_stock_compra)
    FOR v_detalle IN SELECT json_array_elements(p_detalles) LOOP
        INSERT INTO detalle_compra 
            (id_compra, id_producto, cantidad_pedida, cantidad_recibida, precio_costo, subtotal)
        VALUES (
            p_id_compra,
            (v_detalle->>'id_producto')::INTEGER,
            (v_detalle->>'cantidad_pedida')::INTEGER,
            (v_detalle->>'cantidad_recibida')::INTEGER,
            (v_detalle->>'precio_costo')::DECIMAL,
            ((v_detalle->>'cantidad_recibida')::INTEGER * (v_detalle->>'precio_costo')::DECIMAL)
        );
    END LOOP;

EXCEPTION
    WHEN OTHERS THEN
        -- PostgreSQL aborta la transacción y realiza rollback automáticamente al propagarse el error
        RAISE;
END;
$$;
