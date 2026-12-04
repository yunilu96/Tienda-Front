# Fotos de productos

Guardá acá las fotos con el nombre que figura en la columna `imagen` de cada producto.
Si un archivo no existe, el catálogo muestra el ícono de la categoría.

Recomendado: formato `.jpg`, cuadradas o 4:3, fondo blanco, alrededor de 800 px de ancho.

| Producto                    | Categoría   | Archivo                          |
|-----------------------------|-------------|----------------------------------|
| Logitech G Pro X 2          | auriculares | logitech-g-pro-x-2.jpg           |
| Logitech G733               | auriculares | logitech-g733.jpg                |
| Logitech G435               | auriculares | logitech-g435.jpg                |
| Logitech Aurora G735        | auriculares | logitech-aurora-g735.jpg         |
| Logitech H390               | auriculares | logitech-h390.jpg                |
| Logitech G Yeti GX          | microfonos  | logitech-g-yeti-gx.jpg           |
| Logitech G Yeti Orb         | microfonos  | logitech-g-yeti-orb.jpg          |
| Blue Yeti                   | microfonos  | blue-yeti.jpg                    |
| Logitech G560               | parlantes   | logitech-g560.jpg                |
| Logitech Z407               | parlantes   | logitech-z407.jpg                |
| Logitech Z313               | parlantes   | logitech-z313.jpg                |
| Logitech G Pro X TKL        | teclados    | logitech-g-pro-x-tkl.jpg         |
| Logitech G915 TKL           | teclados    | logitech-g915-tkl.jpg            |
| Logitech G213 Prodigy       | teclados    | logitech-g213-prodigy.jpg        |
| Logitech MX Keys S          | teclados    | logitech-mx-keys-s.jpg           |
| Logitech G502 X             | mouses      | logitech-g502-x.jpg              |
| Logitech G Pro X Superlight 2 | mouses    | logitech-g-pro-x-superlight-2.jpg |
| Logitech G305 Lightspeed    | mouses      | logitech-g305-lightspeed.jpg     |
| Logitech MX Master 3S       | mouses      | logitech-mx-master-3s.jpg        |

Para usar otro nombre, otra extensión (.png, .webp) o un link externo, actualizá el
producto con `PUT /api/v1/productos/:id` enviando `"imagen": "/img/productos/archivo.png"`.
