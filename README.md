# api-bff

**Bounded Context:** Capa de API (no es un Bounded Context)

## Responsabilidades

- Es el único punto de entrada del frontend, que además sirve como archivos estáticos.
- Verifica el token JWT y el rol antes de reenviar cada petición (RNF-04, RNF-05, RF-28).
- Orquesta los casos de uso que cruzan servicios (por ejemplo, asignar una incidencia y notificar al técnico).
- Compone las lecturas que combinan datos de varios servicios (detalle de incidencia con costo, historial, dashboard).
- No contiene lógica de negocio ni base de datos propia.

## Sesión y permisos

- Sin sesión solo responden `/api/ping`, `/api/health` y `POST /api/auth/login`.
- El resto exige `Authorization: Bearer <token>`. `/api/usuarios` y `GET /api/incidencias` son solo para `Administrador`; `/api/resumen` es para cualquier usuario con sesión.
- Un administrador no puede desactivar su cuenta ni cambiar su propio rol (409).
- La identidad viaja a los servicios en las cabeceras `x-usuario-id`, `x-usuario-rol` y `x-usuario-nombre`, tomadas del token.
- Un token sigue valiendo hasta vencer (8 horas) aunque se desactive al usuario.

## Casos de uso que orquesta

- Notificaciones: tras confirmar una acción, `api-bff` pide el envío a `ms-comunicaciones` sin bloquear la respuesta (H-08).
- Validación de referencias: antes de escribir, comprueba que existan el técnico o la incidencia en el servicio dueño.
- Cierre de sesión (A-02): no tiene endpoint en un servicio; el token no tiene estado y el cliente lo descarta (H-11).

## Dependencias

Llama a los cinco microservicios. Ningún microservicio llama a otro.

## Variables de entorno

- `PORT`
- `JWT_SECRET` (para verificar el token que emite `ms-usuarios`)
- `URL_MS_USUARIOS`, `URL_MS_INCIDENCIAS`, `URL_MS_PROVEEDORES`, `URL_MS_FINANZAS`, `URL_MS_COMUNICACIONES`
- `CLAVE_INTERNA` (si los servicios no se aíslan en una red privada)
- `TIEMPO_ESPERA_MS` (espera máxima por llamada a un servicio, por defecto 5000)

Cada servicio publica un `.env.example` y los archivos `.env` se excluyen con `.gitignore` (RNF-06).

## Tecnología definida (ADR-0012)

- **Lenguaje y framework:** Node.js + Express.
- **Responsabilidad que justifica el stack:** JWT y roles, orquestación y composición de lecturas.
- **Librerías:** express, jsonwebtoken.
- **Base lógica:** No tiene base de datos propia.
- **Arranque en Docker/Render:** `node server.js`.


## Arranque independiente

Este BFF puede levantarse en su propio repositorio. Primero inicia cada microservicio y su base de datos desde su respectivo repositorio; después, desde esta carpeta, ejecuta docker compose up -d --build. Publica http://localhost:5000 y enruta a los puertos locales 5001–5005. Comprueba el agregado en http://localhost:5000/api/health. En Windows con Docker Desktop, host.docker.internal permite que el contenedor BFF alcance los otros proyectos Compose.

## Cómo ejecutarlo

Solo, con Docker, desde esta carpeta (necesita los microservicios en los puertos 5001 a 5005 del equipo):

```
docker compose up -d --build
```

Queda en http://localhost:5000; verifica con `/api/ping`. Para levantar todo el sistema junto, usa el repositorio sombrilla (`GESTION-DE-INCIDENCIAS-Y-MANTENIMIENTO`) con `make start`.

Pruebas automáticas (no necesitan los microservicios):

```
npm install
npm test
```

## Contrato OpenAPI

Los endpoints de este servicio están definidos en [`openapi.yaml`](openapi.yaml). Cada operación indica en `x-estado` si ya está `implementado`, si es un `esqueleto` o si está `planificado`.

