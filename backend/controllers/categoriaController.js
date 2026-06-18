const pool = require('../config/db');

// GET /api/categorias — Listar todas las categorías activas
const getCategorias = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM categoria WHERE estado = TRUE ORDER BY nombre ASC'
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getCategorias:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/categorias/all — Listar todas (incluye inactivas, solo admin)
const getAllCategorias = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM categoria ORDER BY nombre ASC');
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getAllCategorias:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/categorias/:id — Obtener una categoría por ID
const getCategoriaById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM categoria WHERE id_categoria = $1', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Categoría no encontrada.' });
        }
        return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error en getCategoriaById:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// POST /api/categorias — Crear nueva categoría
const createCategoria = async (req, res) => {
    const { nombre, descripcion } = req.body;

    if (!nombre) {
        return res.status(400).json({ success: false, message: 'El nombre de la categoría es requerido.' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO categoria (nombre, descripcion, estado) VALUES ($1, $2, TRUE) RETURNING *',
            [nombre.trim(), descripcion?.trim() || null]
        );
        return res.status(201).json({ success: true, message: 'Categoría creada exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en createCategoria:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PUT /api/categorias/:id — Actualizar categoría
const updateCategoria = async (req, res) => {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;

    if (!nombre) {
        return res.status(400).json({ success: false, message: 'El nombre de la categoría es requerido.' });
    }

    try {
        const result = await pool.query(
            'UPDATE categoria SET nombre = $1, descripcion = $2 WHERE id_categoria = $3 RETURNING *',
            [nombre.trim(), descripcion?.trim() || null, id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Categoría no encontrada.' });
        }
        return res.status(200).json({ success: true, message: 'Categoría actualizada exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en updateCategoria:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// DELETE /api/categorias/:id — Borrado lógico (desactivar)
const deleteCategoria = async (req, res) => {
    const { id } = req.params;
    try {
        // Verificar que no tenga productos activos asociados
        const productosActivos = await pool.query(
            'SELECT COUNT(*) FROM producto WHERE id_categoria = $1 AND estado = TRUE',
            [id]
        );
        if (parseInt(productosActivos.rows[0].count) > 0) {
            return res.status(409).json({
                success: false,
                message: 'No se puede desactivar la categoría porque tiene productos activos asociados.'
            });
        }

        const result = await pool.query(
            'UPDATE categoria SET estado = FALSE WHERE id_categoria = $1 RETURNING *',
            [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Categoría no encontrada.' });
        }
        return res.status(200).json({ success: true, message: 'Categoría desactivada exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en deleteCategoria:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PATCH /api/categorias/:id/activar — Reactivar categoría
const activarCategoria = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE categoria SET estado = TRUE WHERE id_categoria = $1 RETURNING *',
            [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Categoría no encontrada.' });
        }
        return res.status(200).json({ success: true, message: 'Categoría activada exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en activarCategoria:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

module.exports = { getCategorias, getAllCategorias, getCategoriaById, createCategoria, updateCategoria, deleteCategoria, activarCategoria };
