const pool = require('../config/db');

// GET /api/productos — Listar productos activos con nombre de categoría
const getProductos = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.*, c.nombre AS nombre_categoria
             FROM producto p
             INNER JOIN categoria c ON p.id_categoria = c.id_categoria
             WHERE p.estado = TRUE
             ORDER BY p.nombre ASC`
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getProductos:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/productos/all — Listar todos (incluye inactivos)
const getAllProductos = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.*, c.nombre AS nombre_categoria
             FROM producto p
             INNER JOIN categoria c ON p.id_categoria = c.id_categoria
             ORDER BY p.nombre ASC`
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getAllProductos:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/productos/bajo-stock — Productos con stock bajo (usando vista)
const getProductosBajoStock = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM vw_productos_bajo_stock');
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en getProductosBajoStock:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/productos/:id — Obtener un producto por ID
const getProductoById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            `SELECT p.*, c.nombre AS nombre_categoria
             FROM producto p
             INNER JOIN categoria c ON p.id_categoria = c.id_categoria
             WHERE p.id_producto = $1`,
            [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Producto no encontrado.' });
        }
        return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error en getProductoById:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// GET /api/productos/buscar?q= — Buscar productos por nombre (usando índice idx_producto_nombre)
const buscarProductos = async (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.status(400).json({ success: false, message: 'El parámetro de búsqueda "q" es requerido.' });
    }
    try {
        const result = await pool.query(
            `SELECT p.id_producto, p.nombre, p.precio_venta, p.stock, c.nombre AS nombre_categoria
             FROM producto p
             INNER JOIN categoria c ON p.id_categoria = c.id_categoria
             WHERE p.estado = TRUE AND LOWER(p.nombre) LIKE LOWER($1)
             ORDER BY p.nombre ASC
             LIMIT 20`,
            [`%${q}%`]
        );
        return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error en buscarProductos:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// POST /api/productos — Crear nuevo producto
const createProducto = async (req, res) => {
    const { id_categoria, nombre, descripcion, precio_compra, precio_venta, stock } = req.body;

    if (!id_categoria || !nombre || precio_compra === undefined || precio_venta === undefined) {
        return res.status(400).json({
            success: false,
            message: 'Los campos id_categoria, nombre, precio_compra y precio_venta son requeridos.'
        });
    }
    if (Number(precio_compra) < 0 || Number(precio_venta) < 0) {
        return res.status(400).json({ success: false, message: 'Los precios no pueden ser negativos.' });
    }
    if (Number(stock) < 0) {
        return res.status(400).json({ success: false, message: 'El stock no puede ser negativo.' });
    }

    try {
        // Verificar que la categoría exista y esté activa
        const catCheck = await pool.query(
            'SELECT id_categoria FROM categoria WHERE id_categoria = $1 AND estado = TRUE', [id_categoria]
        );
        if (catCheck.rowCount === 0) {
            return res.status(400).json({ success: false, message: 'La categoría especificada no existe o está inactiva.' });
        }

        const result = await pool.query(
            `INSERT INTO producto (id_categoria, nombre, descripcion, precio_compra, precio_venta, stock, estado)
             VALUES ($1, $2, $3, $4, $5, $6, TRUE) RETURNING *`,
            [id_categoria, nombre.trim(), descripcion?.trim() || null, precio_compra, precio_venta, stock || 0]
        );
        return res.status(201).json({ success: true, message: 'Producto creado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en createProducto:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PUT /api/productos/:id — Actualizar producto
const updateProducto = async (req, res) => {
    const { id } = req.params;
    const { id_categoria, nombre, descripcion, precio_compra, precio_venta } = req.body;

    if (!id_categoria || !nombre || precio_compra === undefined || precio_venta === undefined) {
        return res.status(400).json({
            success: false,
            message: 'Los campos id_categoria, nombre, precio_compra y precio_venta son requeridos.'
        });
    }

    try {
        const result = await pool.query(
            `UPDATE producto
             SET id_categoria = $1, nombre = $2, descripcion = $3, precio_compra = $4, precio_venta = $5
             WHERE id_producto = $6 RETURNING *`,
            [id_categoria, nombre.trim(), descripcion?.trim() || null, precio_compra, precio_venta, id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Producto no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Producto actualizado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en updateProducto:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// DELETE /api/productos/:id — Borrado lógico
const deleteProducto = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE producto SET estado = FALSE WHERE id_producto = $1 RETURNING *',
            [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Producto no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Producto desactivado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en deleteProducto:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PATCH /api/productos/:id/activar — Reactivar producto
const activarProducto = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE producto SET estado = TRUE WHERE id_producto = $1 RETURNING *',
            [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Producto no encontrado.' });
        }
        return res.status(200).json({ success: true, message: 'Producto activado exitosamente.', data: result.rows[0] });
    } catch (error) {
        console.error('Error en activarProducto:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

// PATCH /api/productos/:id/stock — Ajuste manual de stock
const ajustarStock = async (req, res) => {
    const { id } = req.params;
    const { cantidad, observacion } = req.body;

    if (cantidad === undefined || cantidad === null) {
        return res.status(400).json({ success: false, message: 'El campo cantidad es requerido.' });
    }

    try {
        // Obtener stock actual
        const productoResult = await pool.query(
            'SELECT stock FROM producto WHERE id_producto = $1 AND estado = TRUE', [id]
        );
        if (productoResult.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Producto no encontrado o inactivo.' });
        }

        const stockAnterior = productoResult.rows[0].stock;
        const stockNuevo = stockAnterior + Number(cantidad);

        if (stockNuevo < 0) {
            return res.status(400).json({ success: false, message: 'El ajuste resultaría en stock negativo.' });
        }

        await pool.query('UPDATE producto SET stock = $1 WHERE id_producto = $2', [stockNuevo, id]);

        // Registrar en movimiento_inventario
        await pool.query(
            `INSERT INTO movimiento_inventario
             (id_producto, tipo_movimiento, cantidad, stock_anterior, stock_nuevo, observacion, id_usuario)
             VALUES ($1, 'Ajuste Manual', $2, $3, $4, $5, $6)`,
            [id, Math.abs(Number(cantidad)), stockAnterior, stockNuevo, observacion || 'Ajuste manual de stock', req.user.id_usuario]
        );

        return res.status(200).json({
            success: true,
            message: 'Stock ajustado exitosamente.',
            data: { id_producto: Number(id), stock_anterior: stockAnterior, stock_nuevo: stockNuevo }
        });
    } catch (error) {
        console.error('Error en ajustarStock:', error.message);
        return res.status(500).json({ success: false, message: 'Error interno del servidor.', error: error.message });
    }
};

module.exports = {
    getProductos, getAllProductos, getProductosBajoStock, getProductoById,
    buscarProductos, createProducto, updateProducto, deleteProducto,
    activarProducto, ajustarStock
};
