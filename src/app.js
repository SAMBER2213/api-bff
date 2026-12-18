// Arma la aplicación Express. Recibe la configuración para poder probarla con servicios falsos.
const express = require('express');
const fs = require('fs');
const { autenticar, requiereRol } = require('./auth');
const { crearCliente } = require('./clientes/http');
const { asincrona, manejarErrores } = require('./errores');
const rutasAuth = require('./rutas/auth');
const rutasUsuarios = require('./rutas/usuarios');
const rutasProveedores = require('./rutas/proveedores');
const rutasOrdenesServicio = require('./rutas/ordenes-servicio');
const rutasGastos = require('./rutas/gastos');
const rutasPresupuestos = require('./rutas/presupuestos');
const rutasAvisos = require('./rutas/avisos');

function crearApp({ servicios, jwtSecret, claveInterna = '', tiempoEsperaMs = 5000, carpetaPublica }) {
  const app = express();
  const pedir = crearCliente({ servicios, claveInterna, tiempoEsperaMs });
  const sesion = autenticar(jwtSecret);
  
  app.use(express.json());
  app.use('/api/proveedores', sesion, requiereRol('Administrador'), rutasProveedores({ pedir }));
  app.use('/api/ordenes-servicio', sesion, requiereRol('Administrador'), rutasOrdenesServicio({ pedir }));
  app.use('/api/gastos', sesion, requiereRol('Administrador'), rutasGastos({ pedir }));
  app.use('/api/presupuestos', sesion, requiereRol('Administrador'), rutasPresupuestos({ pedir }));
  app.use('/api/avisos', sesion, rutasAvisos({ pedir }));
  // Públicas: ping, health y login. Todo lo demás de /api exige sesión.
  app.get('/api/ping', (req, res) => res.json({ servicio: 'api-bff', estado: 'ok' }));

  app.get('/api/health', asincrona(async (req, res) => {
    const nombres = Object.keys(servicios);
    const resultados = await Promise.allSettled(nombres.map((nombre) => pedir(nombre, '/health')));
    const estados = {};
    nombres.forEach((nombre, i) => {
      estados[nombre] = resultados[i].status === 'fulfilled' ? 'ok' : 'error';
    });
    const todoBien = Object.values(estados).every((estado) => estado === 'ok');
    res.status(todoBien ? 200 : 503).json({ servicio: 'api-bff', estado: todoBien ? 'ok' : 'degradado', servicios: estados });
  }));

  app.use('/api/auth', rutasAuth({ pedir }));
  app.use('/api/usuarios', sesion, requiereRol('Administrador'), rutasUsuarios({ pedir }));

  app.get('/api/incidencias', sesion, requiereRol('Administrador'), asincrona(async (req, res) => {
    const { datos } = await pedir('incidencias', '/incidencias', { usuario: req.usuario });
    res.json(datos);
  }));

  // Lectura compuesta: junta datos de tres servicios (los microservicios no se llaman entre sí).
  app.get('/api/resumen', sesion, asincrona(async (req, res) => {
    const opciones = { usuario: req.usuario };
    const [incidencias, gastos, avisos] = await Promise.allSettled([
      pedir('incidencias', '/incidencias', opciones),
      pedir('finanzas', '/gastos', opciones),
      pedir('comunicaciones', '/avisos', opciones),
    ]);
    const valor = (r) => (r.status === 'fulfilled' ? r.value.datos : null);
    const i = valor(incidencias);
    const g = valor(gastos);
    const a = valor(avisos);
    res.json({
      total_incidencias: i ? i.length : null,
      incidencias_pendientes: i ? i.filter((x) => x.estado === 'Pendiente').length : null,
      gasto_total: g ? Number(g.total_monto || 0) : null,
      avisos_publicados: a ? a.length : null,
    });
  }));

  if (carpetaPublica && fs.existsSync(carpetaPublica)) app.use(express.static(carpetaPublica));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
  app.use(manejarErrores);

  return app;
}

module.exports = { crearApp };
