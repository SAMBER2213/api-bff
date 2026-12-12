const express = require('express');
const { asincrona } = require('../errores');

module.exports = function rutasUsuarios({ pedir }) {
  const rutas = express.Router();
  const ruta = (id) => `/usuarios/${encodeURIComponent(id)}`;

  rutas.get('/', asincrona(async (req, res) => {
    const consulta = new URLSearchParams(req.query).toString();
    const { datos, cabeceras } = await pedir('usuarios', `/usuarios${consulta && `?${consulta}`}`, { usuario: req.usuario });
    res.json({
      datos,
      total_resultados: Number(cabeceras.get('x-total-count')),
      pagina: Number(req.query.pagina || 1),
      limite: Number(req.query.limite || 20),
    });
  }));

  rutas.post('/', asincrona(async (req, res) => {
    const { datos } = await pedir('usuarios', '/usuarios', { metodo: 'POST', cuerpo: req.body, usuario: req.usuario });
    res.status(201).json(datos);
  }));

  rutas.put('/:id', asincrona(async (req, res) => {
    const rol = req.body?.rol;
    if (req.params.id === req.usuario.id && rol !== undefined && rol !== req.usuario.rol) {
      return res.status(409).json({ error: 'No puede cambiar su propio rol', campos: ['rol'] });
    }
    const { datos } = await pedir('usuarios', ruta(req.params.id), { metodo: 'PUT', cuerpo: req.body, usuario: req.usuario });
    res.json(datos);
  }));

  rutas.patch('/:id/desactivar', asincrona(async (req, res) => {
    if (req.params.id === req.usuario.id) {
      return res.status(409).json({ error: 'No puede desactivar su propia cuenta' });
    }
    const { datos } = await pedir('usuarios', `${ruta(req.params.id)}/desactivar`, { metodo: 'PATCH', usuario: req.usuario });
    res.json(datos);
  }));

  return rutas;
};
