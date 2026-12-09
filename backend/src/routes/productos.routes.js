const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const { listar, obtener, crear, actualizar } = require('../controllers/productos.controller');

const router = Router();
const TODOS = ['administrador', 'vendedor', 'almacen', 'facturacion', 'cliente'];

router.get('/productos', autenticar, autorizar(...TODOS), listar);
router.get('/productos/:id', autenticar, autorizar(...TODOS), obtener);
router.post('/productos', autenticar, autorizar('administrador', 'almacen'), crear);
router.put('/productos/:id', autenticar, autorizar('administrador', 'almacen'), actualizar);

module.exports = router;