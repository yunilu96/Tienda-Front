// =====================================================================
//  CONFIGURACIÓN DE LA TIENDA
//  Editá estos datos con la información real de contacto.
// =====================================================================
window.TIENDA_CONFIG = {
    nombre: 'TechStore',
    eslogan: 'Especialistas en Logitech: gaming, streaming y productividad',

    // URL base de la API. El frontend y la API están en subdominios distintos de Hostinger.
    // En la PC se usa la API local; publicado, la de Hostinger.
    apiUrl: ['localhost', '127.0.0.1'].includes(location.hostname)
        ? 'http://localhost:3000/api/v1'
        : 'https://tienda-api.emalderete.com/api/v1',

    // Login con Google: el mismo Client ID que GOOGLE_CLIENT_ID en el .env de la API
    // (Google Cloud Console → APIs y servicios → Credenciales). Vacío = botón deshabilitado.
    // En "Orígenes autorizados de JavaScript" tienen que estar https://tienda-api-front.emalderete.com y,
    // para desarrollo, http://localhost:5500 y http://127.0.0.1:5500
    googleClientId: '613795519117-l891oigkct9mpm56anovi9rvnfmrrk4p.apps.googleusercontent.com',

    // Moneda en la que se muestran los precios. Tiene que coincidir con MP_MONEDA de la API
    // (la moneda en la que cobra Mercado Pago): la tienda trabaja en pesos argentinos
    moneda: { locale: 'es-AR', codigo: 'ARS' },

    contacto: {
        // Número en formato internacional, sin "+" ni espacios. Ej: 5493511234567
        // Si queda vacío (''), el botón abre WhatsApp con el mensaje listo y se elige el contacto.
        whatsapp: '5493815736866',
        email: 'contacto@techstore.com',
        instagram: 'techstore',          // usuario sin "@"
        facebook: 'techstore',           // página sin la URL
        horario: 'Lunes a viernes de 9 a 18 h · Sábados de 9 a 13 h',
        ubicacion: 'Córdoba, Argentina',
    },

    // Slides del carrusel principal. "icono" es una categoría; "enlace" puede ser
    // "#catalogo", "#contacto" o "categoria:<nombre>" para filtrar el catálogo.
    // "imagen" (opcional): foto de fondo, ej. '/img/slides/gaming.jpg' (apaisada, ~1920x800).
    // Con imagen no se muestra el ícono; si queda vacía ('') se usa el degradé de "fondo".
    // "posicion" (opcional): qué parte de la foto mostrar si se recorta, ej. 'center 30%'
    // (0% = arriba, 100% = abajo). Sirve para fotos verticales.
    slides: [
        {
            titulo: 'Todo Logitech en un solo lugar',
            texto: 'Auriculares, micrófonos, parlantes y teclados originales. Mirá el catálogo y consultanos por lo que te interese.',
            boton: 'Ver catálogo', enlace: '#catalogo', icono: 'teclados',
            fondo: 'linear-gradient(120deg, #1a2a55 0%, #0f1115 70%)',
            imagen: '/img/slides/todo-logitech.jpg', posicion: 'center 63%',
        },
        {
            titulo: 'Logitech G para gaming',
            texto: 'Auriculares inalámbricos con sonido envolvente y micrófono para jugar sin cables.',
            boton: 'Ver auriculares', enlace: 'categoria:auriculares', icono: 'auriculares',
            fondo: 'linear-gradient(120deg, #3a1f52 0%, #0f1115 70%)',
            imagen: '/img/slides/auriculares-sonido.jpg', posicion: 'center 18%',
        },
        {
            titulo: 'Tu voz, con calidad de estudio',
            texto: 'Micrófonos Yeti para streaming, podcasts y videollamadas.',
            boton: 'Ver micrófonos', enlace: 'categoria:microfonos', icono: 'microfonos',
            fondo: 'linear-gradient(120deg, #123f37 0%, #0f1115 70%)',
            imagen: '/img/slides/microfonos.jpg', posicion: 'center 40%',
        },
        {
            titulo: 'Armá tu setup Logitech G',
            texto: 'Teclados, auriculares y parlantes que combinan entre sí. Te asesoramos para elegir según tu presupuesto.',
            boton: 'Pedir asesoramiento', enlace: '#contacto', icono: 'teclados',
            fondo: 'linear-gradient(120deg, #1a2a55 0%, #0f1115 70%)',
            imagen: '/img/slides/gaming.jpg', posicion: 'center 45%',
        },
    ],

    servicios: [
        { titulo: 'Asesoramiento Logitech', texto: '¿G Pro, G733 o G435? Te ayudamos a elegir el modelo justo para tu uso y presupuesto.' },
        { titulo: 'Configuración G HUB', texto: 'Te mostramos cómo configurar luces RGB, macros y ecualizador con el software de Logitech.' },
        { titulo: 'Envíos a todo el país', texto: 'Coordinamos el envío o el retiro por nuestro local una vez confirmada la compra.' },
        { titulo: 'Productos originales', texto: 'Todos los productos son nuevos, originales y cuentan con garantía del fabricante.' },
    ],
};
