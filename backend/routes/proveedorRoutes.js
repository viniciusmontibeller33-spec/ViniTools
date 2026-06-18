const express = require('express');
const router = express.Router();
const {
    getProveedores, getAllProveedores, buscarProveedores, getProveedorById,
    createProveedor, updateProveedor, deleteProveedor, activarProveedor, getComprasByProveedor
} = require('../controllers/proveedorController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/buscar', buscarProveedores);
router.get('/all', getAllProveedores);
router.get('/', getProveedores);
router.get('/:id', getProveedorById);
router.get('/:id/compras', getComprasByProveedor);
router.post('/', createProveedor);
router.put('/:id', updateProveedor);
router.delete('/:id', deleteProveedor);
router.patch('/:id/activar', activarProveedor);

module.exports = router;
