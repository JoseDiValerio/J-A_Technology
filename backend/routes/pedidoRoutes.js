const express = require('express');
const router = express.Router();

const {
    crearPedido,
    misPedidos,
    listarPedidos,
    actualizarPedido,
    cancelarPedido,
    cambiarEstado
} = require('../controllers/pedidoController');

const verificarToken = require('../middlewares/verificarToken');
const verificarAdmin = require('../middlewares/verificarAdmin');

router.post('/', verificarToken, crearPedido);
router.get('/mis-pedidos', verificarToken, misPedidos);
router.put('/:id', verificarToken, actualizarPedido);
router.delete('/:id', verificarToken, cancelarPedido);
router.get('/', verificarToken, verificarAdmin, listarPedidos);
router.put('/:id/estado', verificarToken, verificarAdmin, cambiarEstado);

module.exports = router;
