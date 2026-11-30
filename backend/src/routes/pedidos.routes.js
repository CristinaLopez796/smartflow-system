const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const c = require('../controllers/pedidos.controller');

const router = Router();

const VEN = ['administrador', 'vendedor', 'almacen', 'facturacion'];
const GESTIONAN = ['administrador', 'vendedor'];

router.get('/pedidos', autenticar, autorizar(...VEN), c.listar);
router.get('/pedidos/:id', autenticar, autorizar(...VEN), c.obtener);
router.post('/pedidos', autenticar, autorizar(...GESTIONAN), c.crear);
router.put('/pedidos/:id', autenticar, autorizar(...GESTIONAN), c.actualizar);
router.post('/pedidos/:id/confirmar', autenticar, autorizar(...GESTIONAN), c.confirmar);
router.post('/pedidos/:id/cancelar', autenticar, autorizar(...GESTIONAN), c.cancelar);

module.exports = router;