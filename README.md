# Tienda Front

Frontend de catálogo de la tienda de tecnología. Es un sitio estático (HTML + CSS + JavaScript + Bootstrap 5) que muestra los productos de la [**Tienda API**](https://github.com/yunilu96/Tienda.API). Incluye cuentas de usuario (login con email o Google), perfil del cliente y un panel para que el administrador gestione los productos. Todavía no tiene carrito ni pagos: los interesados consultan por WhatsApp, email o redes sociales.

Trabajo Práctico Evaluativo de Laboratorio de Programación, Tecnicatura Superior en Desarrollo de Software..

**Autor/a:** Barrionuevo Romina Belen, Martinez Arias

| Parte                        | Dónde se publica | Proyecto      |
|------------------------------|------------------|---------------|
| Frontend (este proyecto)     | Netlify          | `Tienda.Front`|
| API + base de datos MySQL    | Hostinger        | `Tienda.API`  |

---

## Qué incluye

- Carrusel principal con slides configurables (cada slide puede llevar al catálogo, a contacto o filtrar una categoría).
- Carrusel de destacados (el producto más caro de cada categoría), con 4, 2 o 1 tarjeta por slide según el ancho de la pantalla.
- Catálogo con buscador (ignora tildes y mayúsculas), filtro por categoría con contador y orden por nombre o precio.
- Indicador de disponibilidad: *Disponible*, *Últimas unidades* (3 o menos) o *Sin stock*.
- Detalle del producto en un modal, con botones de WhatsApp y email que ya incluyen el nombre y el código del producto en el mensaje.
- Secciones de servicios y contacto (WhatsApp, email, Instagram, Facebook, horario y ubicación).
- **Cuentas de usuario:** el botón *Iniciar sesión* del menú abre un panel con email y contraseña, el botón de Google y el enlace para crear una cuenta (que abre el panel de registro).
  - Un **cliente** va a su perfil (`perfil.html`): datos de la cuenta, historial de compras y cierre de sesión. En el menú, el botón se reemplaza por un ícono de usuario.
  - El **administrador** va al panel (`admin.html`): lista de productos con búsqueda, y alta, edición y baja con subida de imagen.
  - El token se guarda en `localStorage`. Si la API lo rechaza (sesión vencida, cerrada o iniciada en otro dispositivo), se borra y vuelve a aparecer el botón de login.

## Estructura

```
├── index.html              # Página del catálogo
├── perfil.html             # Perfil del cliente (requiere sesión)
├── admin.html              # Panel de productos (requiere sesión de admin)
├── css/styles.css          # Tema y estilos propios (sobre Bootstrap)
├── js/config.js            # Datos editables: URL de la API, Google Client ID, contacto, slides y servicios
├── js/sesion.js            # Sesión: token, llamadas a la API, botón y paneles de login/registro
├── js/app.js               # Consume la API y arma la página del catálogo
├── js/perfil.js            # Perfil y "Mis compras"
├── js/admin.js             # Alta, edición y baja de productos
├── img/productos/          # Fotos de los productos (ver LEEME.md)
└── netlify.toml            # Configuración de Netlify (sin build)
```

## Configuración

Todo lo editable está en [`js/config.js`](js/config.js): nombre de la tienda, eslogan, moneda, datos de contacto, slides y servicios.

**URL de la API:** el frontend la elige según dónde se abra:

```js
apiUrl: ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:3000/api/v1'           // en la PC
    : 'https://TU-DOMINIO-HOSTINGER/api/v1',   // publicado en Netlify
```

Antes de publicar, reemplazar `TU-DOMINIO-HOSTINGER` por el dominio real de la API en Hostinger.

**Login con Google:** completar `googleClientId` en `js/config.js` con el mismo Client ID que `GOOGLE_CLIENT_ID` en la API. En Google Cloud Console, en *Orígenes autorizados de JavaScript* del Client ID, agregar la URL de Netlify y, para desarrollo, `http://localhost:5500` y `http://127.0.0.1:5500`. Si `googleClientId` queda vacío, el botón de Google aparece deshabilitado.

> La API solo acepta pedidos de los orígenes que figuran en su variable `CORS_ORIGIN`. Ahí tienen que estar la URL de Netlify y, para desarrollo, la de Live Server (ver el README de Tienda.API).

## Ejecutar en local

1. Levantar la API (`pnpm dev` en `Tienda.API`), que queda en `http://localhost:3000`.
2. Abrir esta carpeta en VS Code y abrir `index.html` con **Live Server** (queda en `http://127.0.0.1:5500`).

Abrir `index.html` con doble clic no sirve: la página se carga como `file://`, así que las fotos con rutas `/img/...` no aparecen y la API rechaza el origen.

## Publicar en Netlify

1. Subir este proyecto a su propio repositorio de GitHub.
2. En Netlify: **Add new site → Import an existing project**, elegir el repositorio.
3. Dejar **Build command** vacío y **Publish directory** en `.` (ya viene en `netlify.toml`).
4. Al terminar, copiar la URL del sitio (ej. `https://mi-tienda.netlify.app`) y agregarla a `CORS_ORIGIN` en la API de Hostinger.

También se puede arrastrar la carpeta a **Netlify Drop** (https://app.netlify.com/drop), pero así no se actualiza sola con cada push.

## Imágenes de los productos

- La API guarda en cada producto la ruta de su foto (columna `imagen`, ej. `/img/productos/hyperx-cloud-ii.jpg`). El archivo vive **en este proyecto**, en `img/productos/`, y lo sirve Netlify.
- La lista de archivos esperados para los productos de ejemplo está en [`img/productos/LEEME.md`](img/productos/LEEME.md).
- También se puede usar una URL externa (`https://...`).
- Si un producto no tiene imagen o el archivo no existe, se muestra el ícono de su categoría.
- Para agregarle una foto a un producto: subir el archivo a `img/productos/`, publicar el frontend y actualizar el producto en la API con `PUT /api/v1/productos/:id` enviando `"imagen": "/img/productos/archivo.jpg"`.

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---------|-------|----------|
| "No pudimos cargar el catálogo" | La API no está corriendo o `apiUrl` apunta mal | Revisar `js/config.js` y que la API responda en `/api/v1/salud` |
| En la consola: `blocked by CORS policy` | La URL del frontend no está en `CORS_ORIGIN` de la API | Agregarla (sin `/` al final) y reiniciar la API |
| En la consola: `Mixed Content` | El sitio es `https` y la API es `http` | Usar la URL `https://` de la API en Hostinger |
| Una foto no aparece | El archivo no está en `img/productos/` o el nombre no coincide | Renombrar el archivo o actualizar el producto con `PUT` |
