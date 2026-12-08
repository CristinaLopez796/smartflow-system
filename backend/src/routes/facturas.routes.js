const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const c = require('../controllers/facturas.controller');

const router = Router();

const VEN = ['administrador', 'facturacion', 'vendedor'];
const EMITEN = ['administrador', 'facturacion'];

router.post('/pedidos/:id/factura', autenticar, autorizar(...EMITEN), c.emitir);
router.get('/facturas', autenticar, autorizar(...VEN), c.listar);
router.get('/facturas/:id', autenticar, autorizar(...VEN), c.obtener);
router.get('/facturas/:id/pdf', autenticar, autorizar(...VEN), c.pdf);

module.exports = router;