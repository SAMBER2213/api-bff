const { ErrorServicio } = require('./clientes/http');
const { ErrorServicio } = require('./clientes/http');
const { ErrorServicio } = require('./clientes/http');

// Express 4 no captura los errores de funciones async: esto los manda al manejador final.
const asincrona = (manejador) => (req, res, next) => manejador(req, res, next).catch(next);

// Un 4xx del servicio se devuelve tal cual; lo demás (caído, lento o 5xx) es 502.
function manejarErrores(error, req, res, next) {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'El cuerpo no es un JSON válido' });
  if (error instanceof ErrorServicio) {
    // Un 401 del servicio es un problema de la clave interna, no de la sesión del cliente.
    if (error.estado >= 400 && error.estado < 500 && !(error.estado === 401 && req.path !== '/api/auth/login')) {
      return res.status(error.estado).json(error.cuerpo);
    }
    console.error(error.message);
    return res.status(502).json({ error: 'Un servicio no está respondiendo, intente de nuevo' });
  }
  console.error(error);
  res.status(500).json({ error: 'Error interno' });
}

module.exports = { asincrona, manejarErrores };
