// Cliente HTTP hacia los microservicios: cabeceras, tiempo de espera y errores.

class ErrorServicio extends Error {
  constructor(servicio, estado, cuerpo) {
    super(`${servicio} respondió ${estado || 'sin respuesta'}`);
    this.estado = estado;
    this.cuerpo = cuerpo;
  }
}

function crearCliente({ servicios, claveInterna = '', tiempoEsperaMs = 5000 }) {
  return async function pedir(servicio, ruta, { metodo = 'GET', cuerpo, usuario } = {}) {
    const cabeceras = {};
    if (claveInterna) cabeceras['x-clave-interna'] = claveInterna;
    // La identidad sale del token verificado, nunca de lo que mande el cliente.
    if (usuario) {
      cabeceras['x-usuario-id'] = usuario.id;
      cabeceras['x-usuario-rol'] = usuario.rol;
      cabeceras['x-usuario-nombre'] = encodeURIComponent(usuario.nombre || '');
    }
    if (cuerpo !== undefined) cabeceras['content-type'] = 'application/json';

    let respuesta;
    let datos;
    try {
      respuesta = await fetch(servicios[servicio] + ruta, {
        method: metodo,
        headers: cabeceras,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(tiempoEsperaMs),
      });
      datos = await respuesta.json();
    } catch (error) {
      throw new ErrorServicio(servicio, 0);
    }
    if (!respuesta.ok) throw new ErrorServicio(servicio, respuesta.status, datos);
    return { estado: respuesta.status, datos, cabeceras: respuesta.headers };
  };
}

module.exports = { crearCliente, ErrorServicio };
