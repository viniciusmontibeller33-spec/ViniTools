const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/dashboardController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Proteger todas las rutas de dashboard con autenticación JWT
router.use(authMiddleware);

router.get('/stats', getDashboardStats);

module.exports = router;
