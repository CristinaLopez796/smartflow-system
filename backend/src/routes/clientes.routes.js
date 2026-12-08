const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const { listar, obtener, crear, actualizar } = require('../controllers/clientes.controller');

const router = Router();

router.get('/clientes', autenticar, autorizar('administrador', 'vendedor', 'facturacion'), listar);
router.get('/clientes/:id', autenticar, autorizar('administrador', 'vendedor', 'facturacion'), obtener);
router.post('/clientes', autenticar, autorizar('administrador', 'vendedor'), crear);
router.put('/clientes/:id', autenticar, autorizar('administrador', 'vendedor'), actualizar);

module.exports = router;