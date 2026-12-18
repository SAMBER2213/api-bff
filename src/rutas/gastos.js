const express = require('express');
const { asincrona } = require('../errores');

module.exports = function rutasGastos({ pedir }) {
  const rutas = express.Router();

  // Consultar gastos
  rutas.get('/', asincrona(async (req, res) => {
    const consulta = new URLSearchParams(req.query).toString();
    const { datos } = await pedir('finanzas', `/gastos${consulta ? `?${consulta}` : ''}`, { usuario: req.usuario });
    res.json(datos);
  }));

  // Registrar gasto (valida que la incidencia exista si se envía)
  rutas.post('/', asincrona(async (req, res) => {
    const { incidencia_id } = req.body || {};
    if (incidencia_id) {
      await pedir('incidencias', `/incidencias/${encodeURIComponent(incidencia_id)}`, { usuario: req.usuario });
    }
    const { datos } = await pedir('finanzas', '/gastos', {
      metodo: 'POST',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.status(201).json(datos);
  }));

  return rutas;
};