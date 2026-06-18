const pool = require('../config/db');

// GET /api/proveedores — Listar proveedores activos
const getProveedores = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM proveedor WHERE estado = TRUE ORDER BY nombre ASC'
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getProveedores:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/proveedores/all — Todos (incluye inactivos)
const getAllProveedores = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM proveedor ORDER BY nombre ASC');
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getAllProveedores:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/proveedores/buscar?q= — Buscar proveedores por nombre o NIT
const buscarProveedores = async (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.status(400).json({ success: false, message: 'El parámetro de búsqueda "q" es requerido.' });
    }
    try {
        const result = await pool.query(
            `SELECT * FROM proveedor
             WHERE estado = TRUE
               AND (LOWER(nombre) LIKE LOWER($1) OR LOWER(nombre_comercial) LIKE LOWER($1) OR nit LIKE $1)
             ORDER BY nombre ASC LIMIT 20`,
            [`%${q}%`]
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en buscarProveedores:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/proveedores/:id — Obtener proveedor por ID
const getProveedorById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM proveedor WHERE id_proveedor = $1', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Proveedor no encontrado.' });
        }
        return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error en getProveedorById:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// POST /api/proveedores — Crear nuevo proveedor
const createProveedor = async (req, res) => {
    const { nombre, nit, nombre_comercial, direccion, telefono, correo } = req.body;

    if (!nombre || !nit) {
        return res.status(400).json({ success: false, message: 'El nombre y el NIT son requeridos.' });
    }

    try {
        const nitCheck = await pool.query('SELECT id_proveedor FROM proveedor WHERE nit = $1', [nit]);
        if (nitCheck.rowCount > 0) {
            return res.status(409).json({ success: false, message: 'Ya existe un proveedor con ese NIT.' });
        }

        const result = await pool.query(
            `INSERT INTO proveedor (nombre, nit, nombre_comercial, direccion, telefono, correo, estado)
             VALUES ($1, $2, $3, $4, $5, $6, TRUE) RETURNING *`,
            [
                nombre.trim(), nit.trim(),
                nombre_comercial?.trim() || null,
                direccion?.trim() || null,
                telefono?.trim() || null,
                correo?.trim() || null
            ]
        );
        return res.status(201).json({ success: true, message: 'Proveedor creado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en createProveedor:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PUT /api/proveedores/:id — Actualizar proveedor
const updateProveedor = async (req, res) => {
    const { id } = req.params;
    const { nombre, nit, nombre_comercial, direccion, telefono, correo } = req.body;

    if (!nombre || !nit) {
        return res.status(400).json({ success: false, message: 'El nombre y el NIT son requeridos.' });
    }

    try {
        const nitCheck = await pool.query(
            'SELECT id_proveedor FROM proveedor WHERE nit = $1 AND id_proveedor != $2', [nit, id]
        );
        if (nitCheck.rowCount > 0) {
            return res.status(409).json({ success: false, message: 'Ya existe otro proveedor con ese NIT.' });
        }

        const result = await pool.query(
            `UPDATE proveedor
             SET nombre = $1, nit = $2, nombre_comercial = $3, direccion = $4, telefono = $5, correo = $6
             WHERE id_proveedor = $7 RETURNING *`,
            [
                nombre.trim(), nit.trim(),
                nombre_comercial?.trim() || null,
                direccion?.trim() || null,
                telefono?.trim() || null,
                correo?.trim() || null,
                id
            ]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Proveedor no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Proveedor actualizado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en updateProveedor:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// DELETE /api/proveedores/:id — Borrado lógico
const deleteProveedor = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE proveedor SET estado = FALSE WHERE id_proveedor = $1 RETURNING *', [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Proveedor no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Proveedor desactivado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en deleteProveedor:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PATCH /api/proveedores/:id/activar — Reactivar proveedor
const activarProveedor = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE proveedor SET estado = TRUE WHERE id_proveedor = $1 RETURNING *', [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Proveedor no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Proveedor activado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en activarProveedor:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/proveedores/:id/compras — Historial de compras por proveedor
const getComprasByProveedor = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            `SELECT c.id_compra, c.fecha_orden, c.fecha_recepcion, c.total_orden, c.estado,
                    u.nombre AS nombre_usuario
             FROM compra c
             INNER JOIN usuario u ON c.id_usuario = u.id_usuario
             WHERE c.id_proveedor = $1
             ORDER BY c.fecha_orden DESC`,
            [id]
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getComprasByProveedor:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

module.exports = {
    getProveedores, getAllProveedores, buscarProveedores, getProveedorById,
    createProveedor, updateProveedor, deleteProveedor, activarProveedor, getComprasByProveedor
};
