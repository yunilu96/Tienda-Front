# Fotos de productos

Guardá acá las fotos con el nombre que figura en la columna `imagen` de cada producto.
Si un archivo no existe, el catálogo muestra el ícono de la categoría.

Recomendado: formato `.jpg`, cuadradas o 4:3, fondo blanco, alrededor de 800 px de ancho.

| Producto                 | Archivo                          |
|--------------------------|----------------------------------|
| HyperX Cloud II          | hyperx-cloud-ii.jpg              |
| Blue Yeti                | blue-yeti.jpg                    |
| Dell UltraSharp U2723QE  | dell-ultrasharp-u2723qe.jpg      |
| Logitech Aurora          | logitech-aurora.jpg              |
| Redragon Yama            | redragon-yama.jpg                |
| View Sonic VS            | view-sonic-vs.jpg                |
| JBL Go 4                 | jbl-go-4.jpg                     |
| Asus Prime A320M-K       | asus-prime-a320m-k.jpg           |
| Corsair HS60             | corsair-hs60.jpg                 |
| Razer Seiren X           | razer-seiren-x.jpg               |
| LG UltraGear 27GN950-B   | lg-ultragear-27gn950-b.jpg       |
| SteelSeries Apex Pro     | steelseries-apex-pro.jpg         |
| HyperX Alloy FPS Pro     | hyperx-alloy-fps-pro.jpg         |
| Bose SoundLink Revolve+  | bose-soundlink-revolve.jpg       |
| MSI B450 TOMAHAWK MAX    | msi-b450-tomahawk-max.jpg        |

Para usar otro nombre, otra extensión (.png, .webp) o un link externo, actualizá el
producto con `PUT /api/v1/productos/:id` enviando `"imagen": "/img/productos/archivo.png"`.

.