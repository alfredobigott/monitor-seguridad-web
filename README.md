# Monitor de seguridad web

Herramienta en Node.js que revisa la seguridad básica de los sitios web de organizaciones chicas (comercios, ONG, clubes, escuelas) y genera un informe con puntaje y recomendaciones que se entienden sin conocimientos técnicos.

Proyecto de la Práctica Profesionalizante (Voluntariado autogestionado) de la Tecnicatura en Programación de Teclab, cuatrimestre 2B-26.

## Qué revisa

| Chequeo | Tipo | Estado |
| --- | --- | --- |
| Certificado SSL/TLS y días hasta su vencimiento | Pasivo | Disponible en la CLI |
| Headers de seguridad (HSTS, CSP, X-Frame-Options, etc.) | Pasivo | Pendiente |
| Registros de correo (SPF, DKIM, DMARC) | Pasivo | Pendiente |
| Archivos y rutas expuestas (`.env`, `/admin`, etc.) | Activo | Pendiente |
| Puertos comunes abiertos | Activo | Pendiente |

## Uso responsable

- Los chequeos **pasivos** leen información que cualquier sitio público ya expone (certificado, headers, DNS).
- Los chequeos **activos** solo se ejecutan sobre dominios propios o con autorización del responsable. La configuración de cada sitio obliga a declararlo.
- Para pruebas se usan sitios pensados para eso: [badssl.com](https://badssl.com) y [scanme.nmap.org](http://scanme.nmap.org).

## Alcance por etapas

El núcleo del proyecto es una **API REST** en Node.js. Cada etapa corresponde a un sprint semanal o quincenal.

| Sprint | Entrega | Endpoints |
| --- | --- | --- |
| 1 | Chequeo de vencimiento del certificado SSL, usable desde la terminal | — |
| 2 | Servidor Express, validación con Zod y manejo de errores | `GET /api/ssl/:dominio` |
| 3 | Historial de análisis en SQLite, con capas rutas → servicio → datos | `GET /api/analisis` |
| 4 | Gestión de sitios monitoreados y chequeo de headers | `POST/GET/PUT/DELETE /api/sitios` |
| 5 | Revisiones automáticas, alertas y chequeos de correo | — |
| 6 | Panel web en React que consume la API | — |

Los chequeos activos (archivos expuestos y puertos) se suman al final, si el tiempo alcanza.

## Stack

| Parte | Tecnología | Para qué |
| --- | --- | --- |
| Lenguaje | Node.js 22 LTS + TypeScript | Base del proyecto, con tipos para detectar errores antes de ejecutar |
| API | Express | Servidor HTTP y endpoints REST que exponen los chequeos |
| CLI | commander | Comandos y opciones desde la terminal |
| Chequeos | Módulos nativos `tls`, `dns`, `net` y `fetch` | Certificados, registros DNS, puertos y headers sin dependencias externas |
| Configuración | Zod | Validar el archivo de configuración de cada negocio |
| Historial | SQLite (módulo `node:sqlite` de Node) | Guardar los resultados de cada revisión |
| Programación | node-cron | Correr las revisiones automáticamente |
| Alertas | Telegram Bot API o Nodemailer | Avisar cuando algo falla |
| Panel | React + Vite + Tailwind | Ver el resultado de los chequeos consumiendo la API. Versión de demostración generada con IA; la versión completa llega en el sprint 6 |
| Calidad | Vitest, ESLint, GitHub Actions | Tests, estilo y verificación automática |
| Gestión | Git, GitHub, Trello (Scrum) | Versionado y sprints semanales |
| Asistencia | Claude (IA) | Apoyo en planificación, explicaciones y revisión de código |

## Cómo ejecutarlo

Requiere Node.js 22 o superior.

```bash
npm install
npm run dev -- ejemplo.com
```

### Tests

```bash
npm test
```

Corre los tests con Vitest: el mensaje que se muestra para cada estado del certificado (incluidos los bordes de 30 y 31 días), el cálculo de los días restantes, la validación del dominio, el guardado del historial en SQLite y el endpoint `GET /api/analisis`. Los tests de la base usan una base en memoria, así que no tocan los datos reales. Los tests no usan la red, así que dan siempre el mismo resultado; la conexión real se probó a mano contra sitios públicos de prueba.

## API y panel de demostración

La API expone el chequeo por HTTP y el panel web la consume. Se levantan en dos terminales.

**Terminal 1 (API, en la carpeta del proyecto):**

```bash
npm install
npm run api
```

**Terminal 2 (panel):**

```bash
cd web
npm install
npm run dev
```

Después se abre `http://localhost:5173` en el navegador. El panel reenvía las peticiones a la API (puerto 3000) a través del proxy de Vite, así que la API no necesita abrir CORS.

| Endpoint | Respuesta |
| --- | --- |
| `GET /api/salud` | `{ "estado": "ok" }` si la API está activa |
| `GET /api/ssl/:dominio` | Estado del certificado en JSON, o un error con su código HTTP (400, 404, 502, 504). Cada análisis exitoso se guarda en el historial |
| `GET /api/analisis` | Los últimos análisis guardados, del más nuevo al más viejo. Acepta `?dominio=ejemplo.com` y `?limite=20` (de 1 a 100) |

### Historial en SQLite

El historial se guarda en `data/monitor.db` (se crea solo, y Git lo ignora). Otra ubicación se elige con la variable de entorno `DB_PATH`. Se usa el módulo `node:sqlite` que trae Node, en lugar de una librería externa: no hay que compilar nada al instalar. Node todavía lo marca como experimental, por eso al arrancar puede aparecer un aviso `ExperimentalWarning`.

El código se separa en capas: `src/api/rutas/` recibe las peticiones HTTP, `src/servicios/` coordina el análisis y `src/datos/` es lo único que habla con SQLite. Las consultas usan parámetros (`?`), nunca texto armado con lo que escribe el usuario, para evitar la inyección SQL.

El panel de demostración (`web/`) se generó con asistencia de IA, con el acuerdo del tutor, para mostrar el funcionamiento de la API. La API y los chequeos son el núcleo del proyecto.

## Seguridad del propio proyecto

- No hay credenciales en el código: los tokens y claves van en un archivo `.env` (ver `.env.example`), que no se sube al repositorio.

## Autor

Alfredo · Tecnicatura en Programación, Teclab
