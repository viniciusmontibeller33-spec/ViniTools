const express = require('express');
const router = express.Router();
const {
    getVentas,
    getVentaById,
    createVenta,
    anularVenta
} = require('../controllers/ventaController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Proteger todas las rutas de ventas con autenticación JWT
router.use(authMiddleware);

router.get('/', getVentas);
router.get('/:id', getVentaById);
router.post('/', createVenta);
router.patch('/:id/anular', anularVenta);

module.exports = router;
