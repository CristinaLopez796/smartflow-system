const { Router } = require('express');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');
const {
  listar, obtener, crear, actualizar, cambiarEstado,
} = require('../controllers/usuarios.controller');

const router = Router();

// Solo el administrador gestiona usuarios
router.get('/usuarios', autenticar, autorizar('administrador'), listar);
router.get('/usuarios/:id', autenticar, autorizar('administrador'), obtener);
router.post('/usuarios', autenticar, autorizar('administrador'), crear);
router.patch('/usuarios/:id', autenticar, autorizar('administrador'), actualizar);
router.patch('/usuarios/:id/estado', autenticar, autorizar('administrador'), cambiarEstado);

module.exports = router;
