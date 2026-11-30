# Publication continuity

Status: prepared locally, NOT published; awaiting explicit public-data/artwork permission confirmation requested by the owner. Authenticated account verified: avaldiviezoch. Target independent repository: invitacion-nami. No Mi Gran Día changes, CNAME or DNS changes.

Source is the V05 runtime, copied byte-for-byte except deployment configuration. Complete V05, PSD and restoration snapshots remain local. This repository deliberately excludes those editing and backup resources. Event data: assets/config/event.js; expressions: assets/config/expressions.js.

On another computer: git clone the repository; npm ci; npm run dev. Compile with npm run build. Production base defaults to /invitacion-nami/. For a future custom domain, override VITE_BASE_PATH=/ only after authorization; do not create CNAME now.

GitHub Actions builds on main and manual dispatch, tests Chromium/WebKit, and publishes only dist through github-pages environment using automatic GITHUB_TOKEN/OIDC. No personal token is embedded. Workflow action versions are pinned to verified release commits. Pages must use GitHub Actions as publishing source.

Local verification: npm run build, npx playwright install chromium webkit, npm test. SITE_URL can target the actual published URL; FULL_JOURNEY=1 verifies the arrival in real time. CHROME_PATH optionally selects an installed Chrome. WebKit is a compatibility proxy, not a claim of testing on a physical iPhone or Safari application.

Visibility: public site/repository make the recipient nickname, date, hour, venue, dress code, artwork and source accessible to anyone. HTTPS does not make these private. No credentials or unrelated institutional data are included. Await permission confirmation before public publication.

Official references: https://vite.dev/guide/static-deploy and https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages .

Actual repository URL, Pages URL, workflow run and online verification will be recorded after the authorized deployment. Do not substitute predicted URLs for verified results.

## Verificación previa local

Cuenta autenticada avaldiviezoch; credencial local con ámbitos repo y workflow verificada sin guardar ni publicar su valor. Copia preparada: 62 archivos de ejecución idénticos a V05. Auditoría sin hallazgos de credenciales ni rutas Windows en el código publicable; no PSD, respaldos ni CNAME. Build de 23 archivos, 8,25 MB.

Chrome pasó flujo, seis expresiones, scroll, relectura, recursos y consola, ~59,9 FPS observados. WebKit pasó las mismas comprobaciones, ~21 FPS en el entorno Windows de prueba. WebKit no es una prueba en Safari/iPhone físico. La validación desde GitHub Pages sigue pendiente porque el sitio todavía no está publicado.

Repositorio creado privado y vacío: https://github.com/avaldiviezoch/invitacion-nami (id 1477297826). No se ha hecho push; Actions aún no se ha ejecutado en GitHub y Pages no se ha habilitado. La autorización pendiente cubre tanto la visibilidad pública de los datos del evento como los derechos para publicar personajes, bandera y demás material gráfico derivado de One Piece. No inferir esa autorización de las pruebas técnicas.

Remote origin configurado con URL HTTPS sin credenciales. La publicación pública, primer push de contenidos y habilitación de Pages quedan pendientes de confirmación explícita. No usar GitHub URL predicha como evidencia de sitio activo.

## Autorización recibida
El usuario autorizó expresamente hacer público avaldiviezoch/invitacion-nami y publicar en GitHub Pages. Se añaden noindex/nofollow; reducen indexación, no hacen privado el contenido. Inicio de despliegue autorizado; resultado online se registrará después de comprobarlo.
