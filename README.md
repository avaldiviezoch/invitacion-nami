# Invitación interactiva Nami

**[Abrir la invitación](https://avaldiviezoch.github.io/invitacion-nami/)**

V05 mobile-first: llegada cinematográfica del yate, Nami, apertura del cofre, carta HTML y expresiones interactivas. Sitio estático independiente, publicado por GitHub Actions.

```sh
git clone https://github.com/avaldiviezoch/invitacion-nami.git
cd invitacion-nami
npm ci
npm run dev
```

Node.js 24. `npm run build` compila dist. Cada push a main compila, prueba Chromium/WebKit y despliega en Pages. Los datos del evento están en assets/config/event.js y las reacciones en assets/config/expressions.js.

[Continuidad y validación](CONTINUIDAD.md) · [Estado de Actions](https://github.com/avaldiviezoch/invitacion-nami/actions/workflows/pages.yml)

Sin CNAME, cambios de DNS o integración con Mi Gran Día. PSD y maestros de edición permanecen locales; no se publican credenciales ni modelos. Se incluyen noindex/nofollow, sin prometer privacidad del contenido público.
