const express = require('express');
const { asincrona } = require('../errores');

module.exports = function rutasPresupuestos({ pedir }) {
  const rutas = express.Router();

  // Definir presupuesto anual
  rutas.put('/:anio', asincrona(async (req, res) => {
    const { datos } = await pedir('finanzas', `/presupuestos/${encodeURIComponent(req.params.anio)}`, {
      metodo: 'PUT',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.json(datos);
  }));

  // Gastos contra presupuesto
  rutas.get('/:anio/ejecucion', asincrona(async (req, res) => {
    const { datos } = await pedir('finanzas', `/presupuestos/${encodeURIComponent(req.params.anio)}/ejecucion`, {
      usuario: req.usuario,
    });
    res.json(datos);
  }));

  return rutas;
};