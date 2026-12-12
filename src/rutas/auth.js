const express = require('express');
const { asincrona } = require('../errores');

module.exports = function rutasAuth({ pedir }) {
  const rutas = express.Router();

  rutas.post('/login', asincrona(async (req, res) => {
    const { correo, contrasena } = req.body || {};
    const { datos } = await pedir('usuarios', '/usuarios/login', { metodo: 'POST', cuerpo: { correo, contrasena } });
    res.json(datos);
  }));

  return rutas;
};
