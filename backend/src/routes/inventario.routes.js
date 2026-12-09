const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const c = require('../controllers/inventario.controller');

const router = Router();

const TODOS = ['administrador', 'vendedor', 'almacen', 'facturacion', 'cliente'];
const CONSULTA = ['administrador', 'vendedor', 'almacen'];
const EDITAN = ['administrador', 'almacen'];

router.get('/inventario', autenticar, autorizar(...TODOS), c.listar);
router.get('/inventario/bajo-minimo', autenticar, autorizar(...CONSULTA), c.bajoMinimo);
router.patch('/inventario/:productoId/minimo', autenticar, autorizar(...EDITAN), c.definirMinimo);
router.post('/inventario/:productoId/entradas', autenticar, autorizar(...EDITAN), c.registrarEntrada);
router.post('/inventario/:productoId/ajustes', autenticar, autorizar(...EDITAN), c.ajustar);

module.exports = router;