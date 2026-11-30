# Continuidad — invitación Nami publicada

## Sitio y repositorio

- Sitio HTTPS verificado: https://avaldiviezoch.github.io/invitacion-nami/
- Repositorio público independiente: https://github.com/avaldiviezoch/invitacion-nami
- Workflow: https://github.com/avaldiviezoch/invitacion-nami/actions/workflows/pages.yml
- Primer despliegue del runtime completado correctamente: https://github.com/avaldiviezoch/invitacion-nami/actions/runs/46345363489
- Commit de runtime desplegado y validado: 2a260a7260049ad16832a5ecc0fc9afa8e893e2a.

El usuario autorizó expresamente el repositorio público y GitHub Pages. La autorización pendiente de las notas históricas quedó resuelta. Publicación aislada: no se modificó Mi Gran Día, sus aplicaciones, base de datos, dominio o DNS. Pages tiene HTTPS habilitado, build_type workflow y ningún CNAME.

## Fuente y recursos

La versión publicada es V05_INVITACION_NAMI_MOBILE_REFINED. Sus 62 archivos seleccionados de ejecución se copiaron sin modificar imágenes, diseño, navegación, física ni interacciones. Se añadieron únicamente metadatos noindex/nofollow al HTML y configuración de publicación. Se excluyeron PSD, originales de edición, modelos, respaldos, node_modules, cachés y credenciales. Los maestros y versiones aprobadas permanecen en sus carpetas locales; para edición artística en otra computadora transferir esos maestros de forma privada, nunca mediante este repositorio público.

Entradas principales: index.html; assets/auto-rig/main.js; assets/nami.js (cámara); assets/yacht.js; assets/invitation.js y invitation.css. Datos: assets/config/event.js. Expresiones: assets/config/expressions.js. Se mantienen los recursos Anime2.5DRig/Stretchy Studio y GSAP; no hay inferencia de IA, servicios pagos ni solicitudes de cámara/micrófono.

## Desarrollar desde otra computadora

1. Instalar Git y Node.js 24.
2. `git clone https://github.com/avaldiviezoch/invitacion-nami.git`
3. `cd invitacion-nami` y `npm ci`.
4. `npm run dev` y abrir la URL que imprime Vite, con /invitacion-nami/.
5. Editar, ejecutar `npm run build`, crear commit y `git push origin main`.

Para pruebas: `npx playwright install --with-deps chromium webkit` y `npm test`. CHROME_PATH permite seleccionar Chrome instalado; por defecto se usa Chromium de Playwright. Para verificar la web pública, definir SITE_URL con la URL HTTPS y FULL_JOURNEY=1 antes de npm test.

## Despliegue automático

Cada push a main o ejecución manual inicia Pages. El job build instala con package-lock, compila, verifica Chromium/WebKit y carga exclusivamente dist. El job deploy depende de build y utiliza el entorno github-pages con pages:write e id-token:write. No requiere tokens personales en el repositorio; GITHUB_TOKEN/OIDC son automáticos. Acciones oficiales fijadas a commits de sus releases verificados. Consultar el workflow para el último run, ya que las actualizaciones documentales también lo activan.

Base Vite: /invitacion-nami/. Puede cambiarse mediante VITE_BASE_PATH para un futuro dominio personalizado autorizado. No crear CNAME ni modificar DNS ahora. dist es estático y no depende del servidor de desarrollo ni de una computadora encendida.

## Validación pública realizada

La URL respondió HTTP 200 mediante HTTPS y contiene robots y googlebot con noindex, nofollow. Se ejecutó el recorrido móvil completo en tiempo real desde el dominio público, sin servidor local, en Chrome y WebKit: océano, llegada, cámara, apertura automática, lectura, desplazamiento, seis reacciones, toques repetidos y relectura sin reiniciar. Cero recursos 404, cero errores de consola, cero solicitudes externas al dominio del sitio y cero acceso a dispositivos. Se verificaron los textos del evento.

Rendimiento observado en el entorno de prueba Windows: ~59,7 FPS en Chrome y ~21,5 FPS en WebKit. WebKit es una comprobación de compatibilidad de motor, no una prueba en la aplicación Safari ni en un iPhone físico. Rendimiento y comportamiento en teléfonos físicos requieren la prueba del usuario desde el enlace; no se afirma esa validación.

Las capturas e informes detallados permanecen locales en artifacts, excluidos del repositorio y del sitio. Las actualizaciones documentales posteriores no cambian el runtime validado.

## Visibilidad

Los datos de la invitación y las imágenes son públicos por autorización del usuario. noindex/nofollow reduce indexación por motores que lo respeten; no es control de acceso ni garantía de privacidad. No hay CNAME ni integración con Mi Gran Día.
