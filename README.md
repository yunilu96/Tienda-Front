# Tienda Front

Frontend de catálogo de la tienda de tecnología. Es un sitio estático (HTML + CSS + JavaScript + Bootstrap 5) que muestra los productos de la [**Tienda API**](https://github.com/yunilu96/Tienda.API). Incluye cuentas de usuario (login con email o Google), carrito de compras con pago por Mercado Pago, perfil del cliente con su historial de compras y un panel para que el administrador gestione los productos. También se puede consultar por WhatsApp, email o redes sociales.

Trabajo Práctico Evaluativo de Laboratorio de Programación, Tecnicatura Superior en Desarrollo de Software..

**Autor/a:** Barrionuevo Romina Belen, Martinez Arias

| Parte                        | Dónde se publica | Proyecto y URL |
|------------------------------|------------------|----------------|
| Frontend (este proyecto)     | Hostinger        | `Tienda.Front` · https://tienda-api-front.emalderete.com |
| API + base de datos MySQL    | Hostinger        | `Tienda.API` · https://tienda-api.emalderete.com |

---

## Qué incluye

- Carrusel principal con slides configurables (cada slide puede llevar al catálogo, a contacto o filtrar una categoría).
- Carrusel de destacados (los productos que el admin marca con la estrella del panel), con 4, 2 o 1 tarjeta por slide según el ancho de la pantalla. Si no hay destacados, la sección no se muestra.
- Catálogo con buscador (ignora tildes y mayúsculas), filtro por categoría con contador y orden por nombre o precio.
- Indicador de disponibilidad: *Disponible*, *Últimas unidades* (3 o menos) o *Sin stock*.
- Detalle del producto en un modal, con botones de WhatsApp y email que ya incluyen el nombre y el código del producto en el mensaje.
- Secciones de servicios y contacto (WhatsApp, email, Instagram, Facebook, horario y ubicación).
- **Cuentas de usuario:** el botón *Iniciar sesión* del menú abre un panel con email y contraseña, el botón de Google y el enlace para crear una cuenta (que abre el panel de registro).
  - Un **cliente** se queda en la página donde estaba, y en el menú el botón se reemplaza por un ícono de usuario que lleva a su perfil (`perfil.html`): datos de la cuenta, historial de pedidos con su estado y cierre de sesión. Los pedidos que todavía no pagó (*Pago pendiente* o *Pago rechazado*) se pueden cancelar. Los *Despachados* muestran una barra con un camioncito que simula el envío: tarda 45 segundos mientras la página está abierta (si se cierra o recarga, vuelve a empezar) y al llegar el pedido pasa a *Entregado* (`POST /ordenes/:id/entregar`). Es una simulación para este proyecto de muestra.
  - El **administrador** va al panel (`admin.html`), con dos pestañas:
    - **Productos:** lista con búsqueda, y alta, edición y baja con subida de imagen. La estrella junto al nombre (aparece al pasar el mouse por la fila; queda fija en los destacados) marca qué productos van al carrusel de la home (`PATCH /productos/:id/destacado`).
    - **Pedidos:** todos los pedidos, filtrados por estado (por defecto, los *En preparación*, que son los pagados para preparar; la pestaña muestra cuántos hay). Desde ahí se marcan como *Despachado* o se cancelan. Cancelar un pedido pagado devuelve los productos al stock; el dinero se reintegra desde Mercado Pago.
  - El token se guarda en `localStorage`. Si la API lo rechaza (sesión vencida, cerrada o iniciada en otro dispositivo), se borra y vuelve a aparecer el botón de login.
- **Estados de un pedido:** *Pago pendiente* → (pago aprobado) → *En preparación* → (admin) → *Despachado* → *Entregado*. También pueden quedar en *Pago rechazado* (se puede reintentar el pago) o *Cancelado* (por el cliente si no pagó, o por el admin).
- **Carrito de compras** (panel lateral, botón con contador en el menú):
  - Se agrega desde el detalle del producto, eligiendo la cantidad (hasta el stock disponible).
  - Sin sesión, "Agregar al carrito" abre el login y el producto se agrega solo después de iniciar sesión.
  - Se guarda en la API (no en el navegador): no se pierde al cerrar la página ni si el pago no se completa.
  - Se pueden cambiar cantidades, quitar productos y vaciarlo. Avisa si un producto se quedó sin stock suficiente.
  - **Pagar con Mercado Pago** crea la orden en la API (`POST /pagos/checkout`) y lleva al checkout de Mercado Pago. Al terminar, Mercado Pago vuelve a `pago-exitoso.html`, `pago-pendiente.html` o `pago-fallido.html`, que le piden a la API que verifique el pago (`POST /pagos/confirmar`) y muestran el resultado real.
  - El administrador no ve el carrito.
- Los botones que esperan una respuesta de la API (ingresar, guardar o eliminar un producto, agregar al carrito, pagar) muestran un spinner mientras se procesa el pedido.

## Estructura

```
├── index.html              # Página del catálogo
├── perfil.html             # Perfil del cliente (requiere sesión)
├── admin.html              # Panel de productos (requiere sesión de admin)
├── pago-exitoso.html       # Vuelta desde Mercado Pago: pago aprobado
├── pago-pendiente.html     # Vuelta desde Mercado Pago: pago pendiente
├── pago-fallido.html       # Vuelta desde Mercado Pago: pago no completado
├── css/styles.css          # Tema y estilos propios (sobre Bootstrap)
├── js/config.js            # Datos editables: URL de la API, Google Client ID, contacto, slides y servicios
├── js/sesion.js            # Sesión: token, llamadas a la API, botón y paneles de login/registro
├── js/carrito.js           # Carrito (panel lateral) y pago con Mercado Pago
├── js/pago.js              # Verifica el pago al volver de Mercado Pago y muestra el resultado
├── js/app.js               # Consume la API y arma la página del catálogo
├── js/perfil.js            # Perfil y "Mis compras"
├── js/admin.js             # Alta, edición y baja de productos
├── img/productos/          # Fotos de los productos (ver LEEME.md)
└── .htaccess               # Configuración del servidor en Hostinger (https, caché de fotos, bloqueo de .git)
```

## Configuración

Todo lo editable está en [`js/config.js`](js/config.js): nombre de la tienda, eslogan, moneda, datos de contacto, slides y servicios.

**Moneda:** los precios se muestran en pesos argentinos (`moneda.codigo: 'ARS'`). Tiene que ser la misma moneda que `MP_MONEDA` en la API, que es en la que cobra Mercado Pago: si no coinciden, el cliente ve un precio y se le cobra el mismo número en otra moneda.

**URL de la API:** el frontend la elige según dónde se abra:

```js
apiUrl: ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:3000/api/v1'           // en la PC
    : 'https://tienda-api.emalderete.com/api/v1',  // publicado en Hostinger
```

**Login con Google:** completar `googleClientId` en `js/config.js` con el mismo Client ID que `GOOGLE_CLIENT_ID` en la API. En Google Cloud Console, en *Orígenes autorizados de JavaScript* del Client ID, agregar `https://tienda-api-front.emalderete.com` y, para desarrollo, `http://localhost:5500` y `http://127.0.0.1:5500`. Si `googleClientId` queda vacío, el botón de Google aparece deshabilitado.

> La API solo acepta pedidos de los orígenes que figuran en su variable `CORS_ORIGIN`. Ahí tienen que estar `https://tienda-api-front.emalderete.com` y, para desarrollo, la de Live Server (ver el README de Tienda.API).

## Ejecutar en local

1. Levantar la API (`pnpm dev` en `Tienda.API`), que queda en `http://localhost:3000`.
2. Abrir esta carpeta en VS Code y abrir `index.html` con **Live Server** (queda en `http://127.0.0.1:5500`).

Abrir `index.html` con doble clic no sirve: la página se carga como `file://`, así que las fotos con rutas `/img/...` no aparecen y la API rechaza el origen.

## Crear un producto

1. Iniciar sesión con una cuenta de administrador.
2. Abrir `admin.html` o elegir **Administración** desde el menú.
3. En la pestaña **Productos**, presionar **+ Nuevo producto**.
4. Completar:
   - **Nombre:** entre 2 y 100 caracteres.
   - **Categoría:** elegir una categoría existente cargada por la API.
   - **Precio:** mayor que `0`, con hasta dos decimales.
   - **Stock:** cantidad disponible; debe ser `0` o un número entero mayor.
   - **Imagen:** opcional. Se puede subir un JPG, PNG o WEBP de hasta 2 MB, o indicar una ruta local `/img/productos/archivo.jpg` o una URL externa.
5. Presionar **Crear producto**.

La operación usa `POST /api/v1/productos`. Al pulsar **Editar** en un producto existente se puede modificar cualquiera de esos datos con `PUT /api/v1/productos/:id`; **Eliminar** usa `DELETE /api/v1/productos/:id`: el producto se quita también de los pedidos que lo tenían (se recalcula su total) y los pedidos que solo tenían ese producto se eliminan. El cuadro de confirmación avisa cuántos pedidos se ven afectados.

## Publicar en Hostinger

El frontend se publica en el subdominio **https://tienda-api-front.emalderete.com**, en el mismo servidor de Hostinger que la API. Es un sitio estático: no hay build, se suben los archivos tal cual.

1. En hPanel → **Dominios → Subdominios**, el subdominio `tienda-api-front` ya tiene su carpeta (por ejemplo `public_html/tienda-api-front`).
2. Activar el **certificado SSL** del subdominio (hPanel → **Seguridad → SSL**). Sin https no funcionan el login con Google ni los pedidos a la API.
3. Subir los archivos a esa carpeta, de una de estas formas:
   - **Git** (hPanel → **Avanzado → Git**): conectar este repositorio y elegir la carpeta del subdominio. Para actualizar, tocar **Implementar** (o configurar el despliegue automático).
   - **Administrador de archivos** o FTP: subir todo menos `.git/` e `.idea/`.
4. Verificar que se haya subido el **`.htaccess`** (es un archivo oculto): redirige a https, cachea las fotos una semana y bloquea el acceso a carpetas ocultas como `.git/`, que con el despliegue por Git queda dentro del sitio.
5. En la API, `CORS_ORIGIN` y `FRONTEND_URL` tienen que ser `https://tienda-api-front.emalderete.com` (ver el README de Tienda.API).
6. En Google Cloud Console, agregar `https://tienda-api-front.emalderete.com` a los *Orígenes autorizados de JavaScript* del Client ID.

## Imágenes de los productos

- La API guarda en cada producto la ruta de su foto (columna `imagen`, ej. `/img/productos/hyperx-cloud-ii.jpg`). El archivo vive **en este proyecto**, en `img/productos/`, y se publica junto con el sitio.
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
| El botón de Google muestra un error de origen | El subdominio no está en los *Orígenes autorizados de JavaScript* | Agregarlo en Google Cloud Console (puede tardar unos minutos en aplicarse) |
| Error 500 en todo el sitio después de subirlo | El servidor no acepta alguna regla del `.htaccess` | Revisar el registro de errores en hPanel; como prueba, renombrar el `.htaccess` |
| Una foto no aparece | El archivo no está en `img/productos/` o el nombre no coincide | Renombrar el archivo o actualizar el producto con `PUT` |
