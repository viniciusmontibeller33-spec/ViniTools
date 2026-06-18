const pool = require('../config/db');

// GET /api/inventario/stock — Obtener stock actual de todos los productos activos
const getStockActual = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.id_producto, p.nombre, p.descripcion, p.precio_compra::DECIMAL, 
                    p.precio_venta::DECIMAL, p.stock, p.estado, p.id_categoria,
                    c.nombre AS nombre_categoria
             FROM producto p
             INNER JOIN categoria c ON p.id_categoria = c.id_categoria
             WHERE p.estado = TRUE
             ORDER BY p.nombre ASC`
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getStockActual:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener el stock de productos.',
            error: error.message
        });
    }
};

// GET /api/inventario/bajo-stock — Obtener productos con bajo stock (usando la vista vw_productos_bajo_stock)
const getBajoStock = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM vw_productos_bajo_stock');
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getBajoStock:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener productos bajo stock de la vista.',
            error: error.message
        });
    }
};

// GET /api/inventario/kardex — Obtener historial de movimientos de inventario (Kardex)
const getKardex = async (req, res) => {
    const { id_producto, fecha_inicio, fecha_fin } = req.query;

    let queryText = `
        SELECT mi.id_movimiento, mi.id_producto, mi.fecha_hora, mi.tipo_movimiento,
               mi.cantidad, mi.stock_anterior, mi.stock_nuevo, mi.observacion,
               mi.id_usuario, p.nombre AS nombre_producto, u.username AS operador
        FROM movimiento_inventario mi
        INNER JOIN producto p ON mi.id_producto = p.id_producto
        LEFT JOIN usuario u ON mi.id_usuario = u.id_usuario
    `;
    
    const queryParams = [];
    const conditions = [];

    // Filtro por producto
    if (id_producto) {
        queryParams.push(parseInt(id_producto, 10));
        conditions.push(`mi.id_producto = $${queryParams.length}`);
    }

    // Filtro por fecha de inicio (ej: '2026-06-18')
    if (fecha_inicio) {
        queryParams.push(`${fecha_inicio} 00:00:00`);
        conditions.push(`mi.fecha_hora >= $${queryParams.length}`);
    }

    // Filtro por fecha de fin (ej: '2026-06-18')
    if (fecha_fin) {
        queryParams.push(`${fecha_fin} 23:59:59`);
        conditions.push(`mi.fecha_hora <= $${queryParams.length}`);
    }

    if (conditions.length > 0) {
        queryText += ` WHERE ` + conditions.join(' AND ');
    }

    queryText += ` ORDER BY mi.fecha_hora DESC, mi.id_movimiento DESC`;

    try {
        const result = await pool.query(queryText, queryParams);
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getKardex:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener el historial del Kardex de inventario.',
            error: error.message
        });
    }
};

module.exports = {
    getStockActual,
    getBajoStock,
    getKardex
};
