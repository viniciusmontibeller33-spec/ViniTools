const express = require('express');
const router = express.Router();
const {
    getClientes, getAllClientes, buscarClientes, getClienteById,
    createCliente, updateCliente, deleteCliente, activarCliente
} = require('../controllers/clienteController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/buscar', buscarClientes);
router.get('/all', getAllClientes);
router.get('/', getClientes);
router.get('/:id', getClienteById);
router.post('/', createCliente);
router.put('/:id', updateCliente);
router.delete('/:id', deleteCliente);
router.patch('/:id/activar', activarCliente);

module.exports = router;
