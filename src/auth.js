// Verificación del token y del rol. Solo api-bff revisa tokens (decisión D-03).
const jwt = require('jsonwebtoken');

function autenticar(secreto) {
  return (req, res, next) => {
    const [tipo, token] = (req.get('authorization') || '').split(' ');
    if (tipo !== 'Bearer' || !token) return res.status(401).json({ error: 'Debe iniciar sesión' });
    try {
      const datos = jwt.verify(token, secreto, { algorithms: ['HS256'] });
      req.usuario = { id: datos.sub, rol: datos.rol, nombre: datos.nombre };
      next();
    } catch (error) {
      res.status(401).json({ error: 'La sesión no es válida o ya venció' });
    }
  };
}

const requiereRol = (...roles) => (req, res, next) => {
  if (roles.includes(req.usuario?.rol)) return next();
  res.status(403).json({ error: 'No tiene permiso para esta operación' });
};

module.exports = { autenticar, requiereRol };
