const express = require('express');
const router = express.Router();
const { login, getProfile, changePassword } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/authMiddleware');

// POST /api/auth/login — Pública
router.post('/login', login);

// GET /api/auth/profile — Protegida
router.get('/profile', authMiddleware, getProfile);

// POST /api/auth/change-password — Protegida
router.post('/change-password', authMiddleware, changePassword);

module.exports = router;
