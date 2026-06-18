const express = require('express');
const router = express.Router();
const {
    getProductos,
    getAllProductos,
    getProductosBajoStock,
    getProductoById,
    buscarProductos,
    createProducto,
    updateProducto,
    deleteProducto,
    activarProducto,
    ajustarStock
} = require('../controllers/productoController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas específicas antes de /:id para evitar colisiones
router.get('/buscar', buscarProductos);
router.get('/bajo-stock', getProductosBajoStock);
router.get('/all', getAllProductos);

router.get('/', getProductos);
router.get('/:id', getProductoById);
router.post('/', createProducto);
router.put('/:id', updateProducto);
router.delete('/:id', deleteProducto);
router.patch('/:id/activar', activarProducto);
router.patch('/:id/stock', ajustarStock);

module.exports = router;
