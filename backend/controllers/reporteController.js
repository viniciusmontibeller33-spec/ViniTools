const pool = require('../config/db');

// ============================================================================
// REPORTE DE VENTAS
// GET /api/reportes/ventas
// Filtros: fecha_inicio, fecha_fin, cliente, metodo_pago
// ============================================================================
const getReporteVentas = async (req, res) => {
    const { fecha_inicio, fecha_fin, cliente, metodo_pago } = req.query;

    const params = [];
    const conditions = ["v.estado != 'Anulada'"];

    if (fecha_inicio) {
        params.push(`${fecha_inicio} 00:00:00`);
        conditions.push(`v.fecha_hora >= $${params.length}`);
    }
    if (fecha_fin) {
        params.push(`${fecha_fin} 23:59:59`);
        conditions.push(`v.fecha_hora <= $${params.length}`);
    }
    if (cliente) {
        params.push(`%${cliente}%`);
        conditions.push(`LOWER(COALESCE(cl.nombre, '')) LIKE LOWER($${params.length})`);
    }
    if (metodo_pago) {
        params.push(metodo_pago);
        conditions.push(`v.metodo_pago = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
        const result = await pool.query(
            `SELECT
                v.id_venta,
                v.fecha_hora,
                COALESCE(cl.nombre, 'Cliente Anónimo') AS cliente,
                cl.nit                                  AS nit_cliente,
                u.nombre                                AS vendedor,
                v.subtotal::DECIMAL,
                v.impuesto::DECIMAL,
                v.descuento::DECIMAL,
                v.total::DECIMAL,
                v.metodo_pago,
                v.estado,
                COUNT(dv.id_detalle_venta)::INTEGER     AS total_lineas,
                SUM(dv.cantidad)::INTEGER               AS total_unidades
             FROM venta v
             INNER JOIN usuario u       ON v.id_usuario = u.id_usuario
             LEFT  JOIN cliente cl      ON v.id_cliente = cl.id_cliente
             LEFT  JOIN detalle_venta dv ON v.id_venta  = dv.id_venta
             ${whereClause}
             GROUP BY v.id_venta, v.fecha_hora, cl.nombre, cl.nit,
                      u.nombre, v.subtotal, v.impuesto, v.descuento,
                      v.total, v.metodo_pago, v.estado
             ORDER BY v.fecha_hora DESC`,
            params
        );

        // Resumen global del periodo
        const resumen = {
            total_ventas:      result.rowCount,
            total_ingresos:    result.rows.reduce((a, r) => a + parseFloat(r.total),    0).toFixed(2),
            total_descuentos:  result.rows.reduce((a, r) => a + parseFloat(r.descuento), 0).toFixed(2),
            total_impuestos:   result.rows.reduce((a, r) => a + parseFloat(r.impuesto),  0).toFixed(2)
        };

        return res.status(200).json({ success: true, resumen, data: result.rows });
    } catch (error) {
        console.error('Error en getReporteVentas:', error.message);
        return res.status(500).json({ success: false, message: 'Error al generar reporte de ventas.', error: error.message });
    }
};

// ============================================================================
// REPORTE DE COMPRAS
// GET /api/reportes/compras
// Filtros: fecha_inicio, fecha_fin, proveedor
// ============================================================================
const getReporteCompras = async (req, res) => {
    const { fecha_inicio, fecha_fin, proveedor } = req.query;

    const params = [];
    const conditions = [];

    if (fecha_inicio) {
        params.push(`${fecha_inicio} 00:00:00`);
        conditions.push(`c.fecha_orden >= $${params.length}`);
    }
    if (fecha_fin) {
        params.push(`${fecha_fin} 23:59:59`);
        conditions.push(`c.fecha_orden <= $${params.length}`);
    }
    if (proveedor) {
        params.push(`%${proveedor}%`);
        conditions.push(`LOWER(p.nombre) LIKE LOWER($${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
        const result = await pool.query(
            `SELECT
                c.id_compra,
                c.fecha_orden,
                c.fecha_recepcion,
                p.nombre           AS proveedor,
                p.nit              AS nit_proveedor,
                u.nombre           AS operador,
                c.total_orden::DECIMAL,
                c.estado,
                COUNT(dc.id_detalle_compra)::INTEGER AS total_lineas,
                SUM(dc.cantidad_recibida)::INTEGER    AS total_unidades_recibidas
             FROM compra c
             INNER JOIN proveedor p      ON c.id_proveedor = p.id_proveedor
             INNER JOIN usuario u        ON c.id_usuario   = u.id_usuario
             LEFT  JOIN detalle_compra dc ON c.id_compra   = dc.id_compra
             ${whereClause}
             GROUP BY c.id_compra, c.fecha_orden, c.fecha_recepcion,
                      p.nombre, p.nit, u.nombre, c.total_orden, c.estado
             ORDER BY c.fecha_orden DESC`,
            params
        );

        const resumen = {
            total_compras:  result.rowCount,
            total_invertido: result.rows.reduce((a, r) => a + parseFloat(r.total_orden), 0).toFixed(2)
        };

        return res.status(200).json({ success: true, resumen, data: result.rows });
    } catch (error) {
        console.error('Error en getReporteCompras:', error.message);
        return res.status(500).json({ success: false, message: 'Error al generar reporte de compras.', error: error.message });
    }
};

// ============================================================================
// REPORTE DE CLIENTES
// GET /api/reportes/clientes
// Filtros: fecha_inicio, fecha_fin, cliente
// ============================================================================
const getReporteClientes = async (req, res) => {
    const { fecha_inicio, fecha_fin, cliente } = req.query;

    const params = [];
    const mainConditions = [];
    const joinConditions = ["v.estado != 'Anulada'"];

    if (fecha_inicio) {
        params.push(`${fecha_inicio} 00:00:00`);
        joinConditions.push(`v.fecha_hora >= $${params.length}`);
    }
    if (fecha_fin) {
        params.push(`${fecha_fin} 23:59:59`);
        joinConditions.push(`v.fecha_hora <= $${params.length}`);
    }
    if (cliente) {
        params.push(`%${cliente}%`);
        mainConditions.push(`LOWER(cl.nombre) LIKE LOWER($${params.length})`);
    }

    const joinClause = joinConditions.length > 0 ? `AND ${joinConditions.join(' AND ')}` : '';
    const whereClause = mainConditions.length > 0 ? `WHERE ${mainConditions.join(' AND ')}` : '';

    try {
        const result = await pool.query(
            `SELECT
                cl.id_cliente,
                cl.nombre            AS cliente,
                cl.nit,
                cl.telefono,
                cl.correo,
                cl.estado            AS activo,
                COUNT(v.id_venta)::INTEGER  AS total_compras,
                COALESCE(SUM(v.total), 0)::DECIMAL AS total_gastado,
                MAX(v.fecha_hora)    AS ultima_compra
             FROM cliente cl
             LEFT JOIN venta v ON cl.id_cliente = v.id_cliente ${joinClause}
             ${whereClause}
             GROUP BY cl.id_cliente, cl.nombre, cl.nit, cl.telefono, cl.correo, cl.estado
             ORDER BY total_gastado DESC`,
            params
        );

        const resumen = {
            total_clientes:          result.rowCount,
            clientes_con_compras:    result.rows.filter(r => parseInt(r.total_compras) > 0).length,
            total_ingresos_clientes: result.rows.reduce((a, r) => a + parseFloat(r.total_gastado), 0).toFixed(2)
        };

        return res.status(200).json({ success: true, resumen, data: result.rows });
    } catch (error) {
        console.error('Error en getReporteClientes:', error.message);
        return res.status(500).json({ success: false, message: 'Error al generar reporte de clientes.', error: error.message });
    }
};

// ============================================================================
// REPORTE DE PRODUCTOS MÁS VENDIDOS
// GET /api/reportes/productos
// Filtros: fecha_inicio, fecha_fin, categoria
// ============================================================================
const getReporteProductos = async (req, res) => {
    const { fecha_inicio, fecha_fin, categoria } = req.query;

    const params = [];
    const mainConditions = [];
    const joinConditions = ["v.estado != 'Anulada'"];

    if (fecha_inicio) {
        params.push(`${fecha_inicio} 00:00:00`);
        joinConditions.push(`v.fecha_hora >= $${params.length}`);
    }
    if (fecha_fin) {
        params.push(`${fecha_fin} 23:59:59`);
        joinConditions.push(`v.fecha_hora <= $${params.length}`);
    }
    if (categoria) {
        params.push(`%${categoria}%`);
        mainConditions.push(`LOWER(cat.nombre) LIKE LOWER($${params.length})`);
    }

    const joinClause = joinConditions.length > 0 ? `AND ${joinConditions.join(' AND ')}` : '';
    const whereClause = mainConditions.length > 0 ? `WHERE ${mainConditions.join(' AND ')}` : '';

    try {
        const result = await pool.query(
            `SELECT
                p.id_producto,
                p.nombre                               AS producto,
                cat.nombre                             AS categoria,
                p.precio_compra::DECIMAL,
                p.precio_venta::DECIMAL,
                p.stock                                AS stock_actual,
                COALESCE(SUM(dv.cantidad), 0)::INTEGER AS unidades_vendidas,
                COALESCE(SUM(dv.subtotal), 0)::DECIMAL AS ingresos_generados,
                COUNT(DISTINCT v.id_venta)::INTEGER    AS apariciones_en_ventas
             FROM producto p
             INNER JOIN categoria cat      ON p.id_categoria = cat.id_categoria
             LEFT  JOIN detalle_venta dv   ON p.id_producto  = dv.id_producto
             LEFT  JOIN venta v            ON dv.id_venta     = v.id_venta ${joinClause}
             ${whereClause}
             GROUP BY p.id_producto, p.nombre, cat.nombre,
                      p.precio_compra, p.precio_venta, p.stock
             ORDER BY unidades_vendidas DESC, ingresos_generados DESC`,
            params
        );

        const resumen = {
            total_productos:         result.rowCount,
            total_unidades_vendidas: result.rows.reduce((a, r) => a + parseInt(r.unidades_vendidas || 0), 0),
            total_ingresos:          result.rows.reduce((a, r) => a + parseFloat(r.ingresos_generados || 0), 0).toFixed(2)
        };

        return res.status(200).json({ success: true, resumen, data: result.rows });
    } catch (error) {
        console.error('Error en getReporteProductos:', error.message);
        return res.status(500).json({ success: false, message: 'Error al generar reporte de productos.', error: error.message });
    }
};

// ============================================================================
// REPORTE DE INVENTARIO / MOVIMIENTOS KARDEX
// GET /api/reportes/inventario
// Filtros: fecha_inicio, fecha_fin, categoria, tipo_movimiento
// ============================================================================
const getReporteInventario = async (req, res) => {
    const { fecha_inicio, fecha_fin, categoria, tipo_movimiento } = req.query;

    const params = [];
    const conditions = [];

    if (fecha_inicio) {
        params.push(`${fecha_inicio} 00:00:00`);
        conditions.push(`mi.fecha_hora >= $${params.length}`);
    }
    if (fecha_fin) {
        params.push(`${fecha_fin} 23:59:59`);
        conditions.push(`mi.fecha_hora <= $${params.length}`);
    }
    if (categoria) {
        params.push(`%${categoria}%`);
        conditions.push(`LOWER(cat.nombre) LIKE LOWER($${params.length})`);
    }
    if (tipo_movimiento) {
        params.push(tipo_movimiento);
        conditions.push(`mi.tipo_movimiento = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
        const movimientos = await pool.query(
            `SELECT
                mi.id_movimiento,
                mi.fecha_hora,
                mi.tipo_movimiento,
                mi.cantidad,
                mi.stock_anterior,
                mi.stock_nuevo,
                mi.observacion,
                p.id_producto,
                p.nombre       AS producto,
                cat.nombre     AS categoria,
                u.username     AS operador
             FROM movimiento_inventario mi
             INNER JOIN producto p    ON mi.id_producto = p.id_producto
             INNER JOIN categoria cat ON p.id_categoria = cat.id_categoria
             LEFT  JOIN usuario u     ON mi.id_usuario  = u.id_usuario
             ${whereClause}
             ORDER BY mi.fecha_hora DESC, mi.id_movimiento DESC`,
            params
        );

        // Resumen por tipo de movimiento
        const porTipo = {};
        for (const row of movimientos.rows) {
            const t = row.tipo_movimiento;
            if (!porTipo[t]) porTipo[t] = { count: 0, total_unidades: 0 };
            porTipo[t].count++;
            porTipo[t].total_unidades += parseInt(row.cantidad || 0);
        }

        const resumen = {
            total_movimientos: movimientos.rowCount,
            por_tipo: porTipo
        };

        return res.status(200).json({ success: true, resumen, data: movimientos.rows });
    } catch (error) {
        console.error('Error en getReporteInventario:', error.message);
        return res.status(500).json({ success: false, message: 'Error al generar reporte de inventario.', error: error.message });
    }
};

module.exports = {
    getReporteVentas,
    getReporteCompras,
    getReporteClientes,
    getReporteProductos,
    getReporteInventario
};
