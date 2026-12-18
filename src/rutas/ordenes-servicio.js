
const express = require('express');
const { asincrona } = require('../errores');

module.exports = function rutasOrdenesServicio({ pedir }) {
  const rutas = express.Router();

  // Consultar órdenes de servicio
  rutas.get('/', asincrona(async (req, res) => {
    const consulta = new URLSearchParams(req.query).toString();
    const { datos } = await pedir('proveedores', `/ordenes-servicio${consulta ? `?${consulta}` : ''}`, { usuario: req.usuario });
    res.json(datos);
  }));

  // Generar orden de servicio (valida incidencia primero)
  rutas.post('/', asincrona(async (req, res) => {
    const { incidencia_id } = req.body || {};
    if (incidencia_id) {
      await pedir('incidencias', `/incidencias/${encodeURIComponent(incidencia_id)}`, { usuario: req.usuario });
    }
    const { datos } = await pedir('proveedores', '/ordenes-servicio', {
      metodo: 'POST',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.status(201).json(datos);
  }));

  return rutas;
};