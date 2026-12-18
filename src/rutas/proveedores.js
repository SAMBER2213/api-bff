const express = require('express');
const { asincrona } = require('../errores');

module.exports = function rutasProveedores({ pedir }) {
  const rutas = express.Router();
  const ruta = (id) => `/proveedores/${encodeURIComponent(id)}`;

  // Listar proveedores
  rutas.get('/', asincrona(async (req, res) => {
    const consulta = new URLSearchParams(req.query).toString();
    const { datos } = await pedir('proveedores', `/proveedores${consulta ? `?${consulta}` : ''}`, { usuario: req.usuario });
    res.json(datos);
  }));

  // Registrar proveedor
  rutas.post('/', asincrona(async (req, res) => {
    const { datos } = await pedir('proveedores', '/proveedores', {
      metodo: 'POST',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.status(201).json(datos);
  }));

  // Ficha de un proveedor
  rutas.get('/:id', asincrona(async (req, res) => {
    const { datos } = await pedir('proveedores', ruta(req.params.id), { usuario: req.usuario });
    res.json(datos);
  }));

  // Editar o desactivar proveedor
  rutas.put('/:id', asincrona(async (req, res) => {
    const { datos } = await pedir('proveedores', ruta(req.params.id), {
      metodo: 'PUT',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.json(datos);
  }));

  // Cargar documento de seguridad social (ARL / EPS)
  rutas.post('/:id/documentos', asincrona(async (req, res) => {
    const { datos } = await pedir('proveedores', `${ruta(req.params.id)}/documentos`, {
      metodo: 'POST',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.status(201).json(datos);
  }));

  // Vigencia de documentos
  rutas.get('/:id/documentos/vigencia', asincrona(async (req, res) => {
    const { datos } = await pedir('proveedores', `${ruta(req.params.id)}/documentos/vigencia`, { usuario: req.usuario });
    res.json(datos);
  }));

  // Calificar proveedor
  rutas.post('/:id/calificaciones', asincrona(async (req, res) => {
    const { datos } = await pedir('proveedores', `${ruta(req.params.id)}/calificaciones`, {
      metodo: 'POST',
      cuerpo: req.body,
      usuario: req.usuario,
    });
    res.status(201).json(datos);
  }));

  return rutas;
};