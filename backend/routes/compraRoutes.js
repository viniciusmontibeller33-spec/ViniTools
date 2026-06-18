const express = require('express');
const router = express.Router();
const {
    getCompras,
    getCompraById,
    createCompra
} = require('../controllers/compraController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Proteger todas las rutas de compras con autenticación JWT
router.use(authMiddleware);

router.get('/', getCompras);
router.get('/:id', getCompraById);
router.post('/', createCompra);

module.exports = router;
