const pool = require('../config/db');

// GET /api/ventas — Listar todas las ventas (desde la vista vw_resumen_ventas)
const getVentas = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM vw_resumen_ventas');
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getVentas:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener la lista de ventas.',
            error: error.message
        });
    }
};

// GET /api/ventas/:id — Obtener detalle completo de una venta
const getVentaById = async (req, res) => {
    const { id } = req.params;
    try {
        // Obtener encabezado de la venta con nombre de usuario y cliente
        const ventaResult = await pool.query(
            `SELECT v.*, u.nombre AS nombre_usuario, COALESCE(c.nombre, 'Cliente Anónimo') AS nombre_cliente
             FROM venta v
             INNER JOIN usuario u ON v.id_usuario = u.id_usuario
             LEFT JOIN cliente c ON v.id_cliente = c.id_cliente
             WHERE v.id_venta = $1`,
            [id]
        );

        if (ventaResult.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Venta no encontrada.'
            });
        }

        const venta = ventaResult.rows[0];

        // Obtener los detalles de la venta con nombre de producto
        const detallesResult = await pool.query(
            `SELECT dv.*, p.nombre AS nombre_producto, p.descripcion AS descripcion_producto
             FROM detalle_venta dv
             INNER JOIN producto p ON dv.id_producto = p.id_producto
             WHERE dv.id_venta = $1
             ORDER BY dv.id_detalle_venta ASC`,
            [id]
        );

        venta.detalles = detallesResult.rows;

        return res.status(200).json({
            success: true,
            data: venta
        });
    } catch (error) {
        console.error('Error en getVentaById:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener el detalle de la venta.',
            error: error.message
        });
    }
};

// POST /api/ventas — Registrar una nueva venta
const createVenta = async (req, res) => {
    const { id_cliente, metodo_pago, descuento, impuesto_pct, detalles } = req.body;
    const id_usuario = req.user.id_usuario;

    // Validaciones requeridas
    if (!metodo_pago) {
        return res.status(400).json({
            success: false,
            message: 'El método de pago es requerido.'
        });
    }

    if (!detalles || !Array.isArray(detalles) || detalles.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'La venta debe contener al menos un detalle de producto.'
        });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Llamar al procedimiento almacenado sp_registrar_venta
        // Parámetros: p_id_cliente, p_id_usuario, p_metodo_pago, p_descuento, p_impuesto_pct, p_detalles, INOUT p_id_venta
        const result = await client.query(
            'CALL sp_registrar_venta($1, $2, $3, $4, $5, $6, $7)',
            [
                id_cliente || null,
                id_usuario,
                metodo_pago,
                descuento || 0,
                impuesto_pct || 0,
                JSON.stringify(detalles),
                null
            ]
        );

        const id_venta = result.rows[0].p_id_venta;

        await client.query('COMMIT');

        // Obtener la venta recién creada para retornar la información completa
        const ventaResult = await pool.query(
            `SELECT v.*, u.nombre AS nombre_usuario, COALESCE(c.nombre, 'Cliente Anónimo') AS nombre_cliente
             FROM venta v
             INNER JOIN usuario u ON v.id_usuario = u.id_usuario
             LEFT JOIN cliente c ON v.id_cliente = c.id_cliente
             WHERE v.id_venta = $1`,
            [id_venta]
        );

        return res.status(201).json({
            success: true,
            message: 'Venta registrada exitosamente.',
            data: ventaResult.rows[0]
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error al registrar venta:', error.message);
        
        // Detectar si el error es debido a stock insuficiente (lanzado por el trigger)
        const isStockError = error.message.includes('Stock insuficiente');
        return res.status(isStockError ? 400 : 500).json({
            success: false,
            message: isStockError ? error.message : 'Error al procesar la venta en el servidor.',
            error: error.message
        });
    } finally {
        client.release();
    }
};

// PATCH /api/ventas/:id/anular — Anular una venta existente
const anularVenta = async (req, res) => {
    const { id } = req.params;
    const { motivo_anulacion } = req.body;
    const id_usuario = req.user.id_usuario;

    if (!motivo_anulacion || motivo_anulacion.trim() === '') {
        return res.status(400).json({
            success: false,
            message: 'El motivo de la anulación es requerido.'
        });
    }

    try {
        // Actualizar el estado de la venta a 'Anulada'
        // Esto dispara el trigger tg_anulacion_venta que incrementará el stock e insertará en Kardex.
        const result = await pool.query(
            `UPDATE venta 
             SET estado = 'Anulada', id_usuario = $1, motivo_anulacion = $2
             WHERE id_venta = $3 AND estado != 'Anulada'
             RETURNING *`,
            [id_usuario, motivo_anulacion.trim(), id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Venta no encontrada o ya se encuentra anulada.'
            });
        }

        // Registrar acción en auditoría
        await pool.query(
            `INSERT INTO auditoria (usuario, accion, tabla_afectada, descripcion)
             VALUES ($1, 'Anulación', 'venta', $2)`,
            [req.user.username, `Anulación de venta ID: ${id}. Motivo: ${motivo_anulacion.trim()}`]
        );

        return res.status(200).json({
            success: true,
            message: 'Venta anulada exitosamente. El inventario ha sido restablecido.',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error en anularVenta:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error interno al anular la venta.',
            error: error.message
        });
    }
};

module.exports = {
    getVentas,
    getVentaById,
    createVenta,
    anularVenta
};
