// Solo arranque: lee la configuración del entorno y levanta la aplicación.
const path = require('path');
const { crearApp } = require('./src/app');

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'secreto-de-desarrollo-cambiar';
if (!process.env.JWT_SECRET) console.warn('AVISO: JWT_SECRET no definido, se usa el secreto de desarrollo');

const app = crearApp({
  jwtSecret: JWT_SECRET,
  claveInterna: process.env.CLAVE_INTERNA || '',
  tiempoEsperaMs: Number(process.env.TIEMPO_ESPERA_MS) || 5000,
  carpetaPublica: path.join(__dirname, 'public'),
  servicios: {
    usuarios: process.env.URL_MS_USUARIOS || 'http://ms-usuarios:3001',
    incidencias: process.env.URL_MS_INCIDENCIAS || 'http://ms-incidencias:3002',
    proveedores: process.env.URL_MS_PROVEEDORES || 'http://ms-proveedores:3003',
    finanzas: process.env.URL_MS_FINANZAS || 'http://ms-finanzas:3004',
    comunicaciones: process.env.URL_MS_COMUNICACIONES || 'http://ms-comunicaciones:3005',
  },
});

app.listen(PORT, () => console.log(`api-bff escuchando en el puerto ${PORT}`));
