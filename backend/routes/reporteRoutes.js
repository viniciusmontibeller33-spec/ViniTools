const express = require('express');
const router = express.Router();
const {
    getReporteVentas,
    getReporteCompras,
    getReporteClientes,
    getReporteProductos,
    getReporteInventario
} = require('../controllers/reporteController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Proteger todas las rutas de reportes con autenticación JWT
router.use(authMiddleware);

router.get('/ventas',     getReporteVentas);
router.get('/compras',    getReporteCompras);
router.get('/clientes',   getReporteClientes);
router.get('/productos',  getReporteProductos);
router.get('/inventario', getReporteInventario);

module.exports = router;
