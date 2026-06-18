const pool = require('../config/db');

// GET /api/clientes — Listar clientes activos
const getClientes = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM cliente WHERE estado = TRUE ORDER BY nombre ASC'
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getClientes:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/clientes/all — Todos los clientes (incluye inactivos)
const getAllClientes = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM cliente ORDER BY nombre ASC');
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getAllClientes:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/clientes/buscar?q= — Buscar clientes por nombre o NIT
const buscarClientes = async (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.status(400).json({ success: false, message: 'El parámetro de búsqueda "q" es requerido.' });
    }
    try {
        const result = await pool.query(
            `SELECT * FROM cliente
             WHERE estado = TRUE
               AND (LOWER(nombre) LIKE LOWER($1) OR nit LIKE $1)
             ORDER BY nombre ASC LIMIT 20`,
            [`%${q}%`]
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en buscarClientes:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/clientes/:id — Obtener cliente por ID
const getClienteById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM cliente WHERE id_cliente = $1', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Cliente no encontrado.' });
        }
        return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error en getClienteById:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// POST /api/clientes — Crear nuevo cliente
const createCliente = async (req, res) => {
    const { nombre, nit, telefono, correo } = req.body;

    if (!nombre || !nit) {
        return res.status(400).json({ success: false, message: 'El nombre y el NIT son requeridos.' });
    }

    try {
        // Verificar NIT único
        const nitCheck = await pool.query('SELECT id_cliente FROM cliente WHERE nit = $1', [nit]);
        if (nitCheck.rowCount > 0) {
            return res.status(409).json({ success: false, message: 'Ya existe un cliente con ese NIT.' });
        }

        const result = await pool.query(
            `INSERT INTO cliente (nombre, nit, telefono, correo, estado)
             VALUES ($1, $2, $3, $4, TRUE) RETURNING *`,
            [nombre.trim(), nit.trim(), telefono?.trim() || null, correo?.trim() || null]
        );
        return res.status(201).json({ success: true, message: 'Cliente creado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en createCliente:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PUT /api/clientes/:id — Actualizar cliente
const updateCliente = async (req, res) => {
    const { id } = req.params;
    const { nombre, nit, telefono, correo } = req.body;

    if (!nombre || !nit) {
        return res.status(400).json({ success: false, message: 'El nombre y el NIT son requeridos.' });
    }

    try {
        // Verificar NIT único excluyendo al cliente actual
        const nitCheck = await pool.query(
            'SELECT id_cliente FROM cliente WHERE nit = $1 AND id_cliente != $2', [nit, id]
        );
        if (nitCheck.rowCount > 0) {
            return res.status(409).json({ success: false, message: 'Ya existe otro cliente con ese NIT.' });
        }

        const result = await pool.query(
            `UPDATE cliente SET nombre = $1, nit = $2, telefono = $3, correo = $4
             WHERE id_cliente = $5 RETURNING *`,
            [nombre.trim(), nit.trim(), telefono?.trim() || null, correo?.trim() || null, id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Cliente no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Cliente actualizado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en updateCliente:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// DELETE /api/clientes/:id — Borrado lógico
const deleteCliente = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE cliente SET estado = FALSE WHERE id_cliente = $1 RETURNING *', [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Cliente no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Cliente desactivado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en deleteCliente:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PATCH /api/clientes/:id/activar — Reactivar cliente
const activarCliente = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE cliente SET estado = TRUE WHERE id_cliente = $1 RETURNING *', [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Cliente no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Cliente activado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en activarCliente:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

module.exports = { getClientes, getAllClientes, buscarClientes, getClienteById, createCliente, updateCliente, deleteCliente, activarCliente };
