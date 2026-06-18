const express = require('express');
const router = express.Router();
const {
    getStockActual,
    getBajoStock,
    getKardex
} = require('../controllers/inventarioController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Proteger todas las rutas de inventario con autenticación JWT
router.use(authMiddleware);

router.get('/stock', getStockActual);
router.get('/bajo-stock', getBajoStock);
router.get('/kardex', getKardex);

module.exports = router;
