const express = require('express');
const router = express.Router();
const {
    getCategorias,
    getAllCategorias,
    getCategoriaById,
    createCategoria,
    updateCategoria,
    deleteCategoria,
    activarCategoria
} = require('../controllers/categoriaController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

router.get('/', getCategorias);
router.get('/all', getAllCategorias);
router.get('/:id', getCategoriaById);
router.post('/', createCategoria);
router.put('/:id', updateCategoria);
router.delete('/:id', deleteCategoria);
router.patch('/:id/activar', activarCategoria);

module.exports = router;
