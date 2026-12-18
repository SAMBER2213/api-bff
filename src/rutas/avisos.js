const express = require('express');
const { requiereRol } = require('../auth');
const { asincrona } = require('../errores');

module.exports = function rutasAvisos({ pedir }) {
  const rutas = express.Router();

  // Consultar avisos (todos los roles)
  rutas.get('/', asincrona(async (req, res) => {
    const consulta = new URLSearchParams(req.query).toString();
    const { datos } = await pedir('comunicaciones', `/avisos${consulta ? `?${consulta}` : ''}`, { usuario: req.usuario });
    res.json(datos);
  }));

  // Publicar aviso (solo Administrador)
  rutas.post('/', requiereRol('Administrador'), asincrona(async (req, res) => {
    const { datos } = await pedir('comunicaciones', '/avisos', {
      metodo: 'POST',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.status(201).json(datos);
  }));

  return rutas;
};