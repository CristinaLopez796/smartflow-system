const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const { listar } = require('../controllers/roles.controller');

const router = Router();

router.get('/roles', autenticar, autorizar('administrador'), listar);

module.exports = router;