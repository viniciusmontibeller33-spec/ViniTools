const pool = require('../config/db');

// GET /api/compras — Listar todas las compras
const getCompras = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT c.*, p.nombre AS nombre_proveedor, u.nombre AS nombre_usuario
             FROM compra c
             INNER JOIN proveedor p ON c.id_proveedor = p.id_proveedor
             INNER JOIN usuario u ON c.id_usuario = u.id_usuario
             ORDER BY c.fecha_orden DESC`
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getCompras:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener la lista de compras.',
            error: error.message
        });
    }
};

// GET /api/compras/:id — Obtener detalle completo de una compra
const getCompraById = async (req, res) => {
    const { id } = req.params;
    try {
        // Obtener encabezado de la compra
        const compraResult = await pool.query(
            `SELECT c.*, p.nombre AS nombre_proveedor, p.nit AS nit_proveedor, u.nombre AS nombre_usuario
             FROM compra c
             INNER JOIN proveedor p ON c.id_proveedor = p.id_proveedor
             INNER JOIN usuario u ON c.id_usuario = u.id_usuario
             WHERE c.id_compra = $1`,
            [id]
        );

        if (compraResult.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Compra no encontrada.'
            });
        }

        const compra = compraResult.rows[0];

        // Obtener líneas de detalle de la compra
        const detallesResult = await pool.query(
            `SELECT dc.*, p.nombre AS nombre_producto, p.descripcion AS descripcion_producto
             FROM detalle_compra dc
             INNER JOIN producto p ON dc.id_producto = p.id_producto
             WHERE dc.id_compra = $1
             ORDER BY dc.id_detalle_compra ASC`,
            [id]
        );

        compra.detalles = detallesResult.rows;

        return res.status(200).json({
            success: true,
            data: compra
        });
    } catch (error) {
        console.error('Error en getCompraById:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener el detalle de la compra.',
            error: error.message
        });
    }
};

// POST /api/compras — Registrar una nueva compra (abastecimiento)
const createCompra = async (req, res) => {
    const { id_proveedor, detalles } = req.body;
    const id_usuario = req.user.id_usuario;

    // Validaciones requeridas
    if (!id_proveedor) {
        return res.status(400).json({
            success: false,
            message: 'El ID del proveedor es requerido.'
        });
    }

    if (!detalles || !Array.isArray(detalles) || detalles.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'La compra debe contener al menos un detalle de producto.'
        });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Llamar al procedimiento almacenado sp_registrar_compra
        // Parámetros: p_id_proveedor, p_id_usuario, p_detalles, INOUT p_id_compra
        const result = await client.query(
            'CALL sp_registrar_compra($1, $2, $3, $4)',
            [
                id_proveedor,
                id_usuario,
                JSON.stringify(detalles),
                null
            ]
        );

        const id_compra = result.rows[0].p_id_compra;

        await client.query('COMMIT');

        // Obtener la compra recién creada
        const compraResult = await pool.query(
            `SELECT c.*, p.nombre AS nombre_proveedor, u.nombre AS nombre_usuario
             FROM compra c
             INNER JOIN proveedor p ON c.id_proveedor = p.id_proveedor
             INNER JOIN usuario u ON c.id_usuario = u.id_usuario
             WHERE c.id_compra = $1`,
            [id_compra]
        );

        return res.status(201).json({
            success: true,
            message: 'Compra registrada exitosamente. El inventario ha sido incrementado.',
            data: compraResult.rows[0]
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error al registrar compra:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Error al registrar la compra en el servidor.',
            error: error.message
        });
    } finally {
        client.release();
    }
};

module.exports = {
    getCompras,
    getCompraById,
    createCompra
};
