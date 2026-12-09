const AppError = require('../utils/AppError');

// Uso: autorizar('administrador', 'vendedor')
// Deja pasar solo a los roles de la lista; a los demás les responde 403.
function autorizar(...rolesPermitidos) {
  return (req, res, next) => {
    // Debe ir después de "autenticar", que es quien llena req.usuario
    if (!req.usuario) {
      return next(new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión.'));
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return next(new AppError(403, 'PROHIBIDO', 'No tienes permiso para realizar esta acción.'));
    }
    next();
  };
}

module.exports = autorizar;