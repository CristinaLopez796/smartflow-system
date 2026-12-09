const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const c = require('../controllers/dashboard.controller');

const router = Router();

router.get('/dashboard', autenticar, autorizar('administrador'), c.resumen);

module.exports = router;