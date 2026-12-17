const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const jwt = require('jsonwebtoken');
const { crearApp } = require('../src/app');

const SECRETO = 'secreto-de-prueba';
const ADMIN = '64f000000000000000000003';
const recibidas = [];
let falso;
let servidor;
let base;
let respuestaFinanzas = { codigo: 500, datos: { error: 'falla' } };

// Servidor que hace de microservicio y anota lo que le llega.
function servicioFalso(req, res) {
  let cuerpo = '';
  req.on('data', (parte) => { cuerpo += parte; });
  req.on('end', () => {
    recibidas.push({ metodo: req.method, ruta: req.url, cabeceras: req.headers, cuerpo });
    const responder = (codigo, datos, extra = {}) => {
      res.writeHead(codigo, { 'content-type': 'application/json', ...extra });
      res.end(JSON.stringify(datos));
    };
    if (req.url === '/usuarios/login') {
      return JSON.parse(cuerpo).contrasena === 'Demo1234'
        ? responder(200, { token: 't', usuario: {} })
        : responder(401, { error: 'Correo o contraseña incorrectos' });
    }
    if (req.url.startsWith('/gastos')) {
      return responder(respuestaFinanzas.codigo, respuestaFinanzas.datos);
    }
    if (req.method === 'POST') return responder(409, { error: 'El correo ya está registrado' });
    responder(200, [], { 'x-total-count': '7' });
  });
}

const token = (rol, opciones = { expiresIn: '1h' }, secreto = SECRETO) =>
  jwt.sign({ sub: ADMIN, rol, nombre: 'Marta Ríos' }, secreto, opciones);

async function pedir(metodo, ruta, { rol, bearer, cuerpo, cabeceras = {} } = {}) {
  if (rol) bearer = token(rol);
  const respuesta = await fetch(base + ruta, {
    method: metodo,
    headers: {
      ...cabeceras,
      ...(bearer && { authorization: `Bearer ${bearer}` }),
      ...(cuerpo && { 'content-type': 'application/json' }),
    },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  return { codigo: respuesta.status, cuerpo: await respuesta.json() };
}

before(async () => {
  falso = http.createServer(servicioFalso).listen(0);
  const url = `http://127.0.0.1:${falso.address().port}`;
  const servicios = { usuarios: url, incidencias: url, finanzas: url, comunicaciones: url, proveedores: 'http://127.0.0.1:1' };
  servidor = crearApp({ servicios, jwtSecret: SECRETO, claveInterna: 'clave' }).listen(0);
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => { servidor.close(); falso.close(); });

test('sin token, con token vencido o mal firmado responde 401', async () => {
  for (const ruta of ['/api/usuarios', '/api/resumen', '/api/incidencias']) {
    assert.strictEqual((await pedir('GET', ruta)).codigo, 401, ruta);
  }
  const vencido = token('Administrador', { expiresIn: -10 });
  const ajeno = token('Administrador', { expiresIn: '1h' }, 'otro');
  assert.strictEqual((await pedir('GET', '/api/usuarios', { bearer: vencido })).codigo, 401);
  assert.strictEqual((await pedir('GET', '/api/usuarios', { bearer: ajeno })).codigo, 401);
});

test('un rol sin permiso recibe 403 y no se llama al servicio', async () => {
  recibidas.length = 0;
  for (const rol of ['Residente', 'Tecnico']) {
    assert.strictEqual((await pedir('GET', '/api/usuarios', { rol })).codigo, 403);
    assert.strictEqual((await pedir('GET', '/api/incidencias', { rol })).codigo, 403);
  }
  assert.strictEqual(recibidas.length, 0);
});

test('la lista de usuarios sale con total y la identidad viene del token', async () => {
  recibidas.length = 0;
  const { codigo, cuerpo } = await pedir('GET', '/api/usuarios?rol=Tecnico&pagina=2', {
    rol: 'Administrador',
    cabeceras: { 'x-usuario-id': 'falso' },
  });
  assert.strictEqual(codigo, 200);
  assert.deepStrictEqual(cuerpo, { datos: [], total_resultados: 7, pagina: 2, limite: 20 });
  assert.strictEqual(recibidas[0].ruta, '/usuarios?rol=Tecnico&pagina=2');
  assert.strictEqual(recibidas[0].cabeceras['x-usuario-id'], ADMIN);
  assert.strictEqual(recibidas[0].cabeceras['x-usuario-nombre'], encodeURIComponent('Marta Ríos'));
  assert.strictEqual(recibidas[0].cabeceras['x-clave-interna'], 'clave');
});

test('un administrador no puede desactivarse ni cambiar su propio rol', async () => {
  recibidas.length = 0;
  const rol = 'Administrador';
  assert.strictEqual((await pedir('PATCH', `/api/usuarios/${ADMIN}/desactivar`, { rol })).codigo, 409);
  assert.strictEqual((await pedir('PUT', `/api/usuarios/${ADMIN}`, { rol, cuerpo: { rol: 'Residente' } })).codigo, 409);
  assert.strictEqual(recibidas.length, 0);
  assert.strictEqual((await pedir('PUT', `/api/usuarios/${ADMIN}`, { rol, cuerpo: { nombre: 'Marta' } })).codigo, 200);
});

test('los errores 4xx del servicio se devuelven tal cual, incluido el login', async () => {
  const crear = await pedir('POST', '/api/usuarios', { rol: 'Administrador', cuerpo: { nombre: 'x' } });
  assert.strictEqual(crear.codigo, 409);
  const mal = await pedir('POST', '/api/auth/login', { cuerpo: { correo: 'a@b.co', contrasena: 'mala' } });
  assert.strictEqual(mal.codigo, 401);
  assert.strictEqual(mal.cuerpo.error, 'Correo o contraseña incorrectos');
  const bien = await pedir('POST', '/api/auth/login', { cuerpo: { correo: 'a@b.co', contrasena: 'Demo1234' } });
  assert.strictEqual(bien.codigo, 200);
});

test('el resumen responde aunque un servicio falle, y health avisa del caído', async () => {
  const resumen = await pedir('GET', '/api/resumen', { rol: 'Residente' });
  assert.strictEqual(resumen.codigo, 200);
  assert.strictEqual(resumen.cuerpo.gasto_total, null);
  assert.strictEqual(resumen.cuerpo.total_incidencias, 0);
  const salud = await pedir('GET', '/api/health');
  assert.strictEqual(salud.codigo, 503);
  assert.strictEqual(salud.cuerpo.servicios.proveedores, 'error');
});

test('el resumen usa el total_monto de la respuesta de finanzas', async () => {
  respuestaFinanzas = {
    codigo: 200,
    datos: {
      gastos: [{ gasto_id: 'gasto-1', monto: 75 }],
      total_monto: 75,
    },
  };
  try {
    const resumen = await pedir('GET', '/api/resumen', { rol: 'Administrador' });
    assert.strictEqual(resumen.codigo, 200);
    assert.strictEqual(resumen.cuerpo.gasto_total, 75);
  } finally {
    respuestaFinanzas = { codigo: 500, datos: { error: 'falla' } };
  }
});

test('un servicio caído da 502', async () => {
  const otro = crearApp({ servicios: { usuarios: 'http://127.0.0.1:1' }, jwtSecret: SECRETO }).listen(0);
  const respuesta = await fetch(`http://127.0.0.1:${otro.address().port}/api/usuarios`, {
    headers: { authorization: `Bearer ${token('Administrador')}` },
  });
  otro.close();
  assert.strictEqual(respuesta.status, 502);
});
