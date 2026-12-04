// =====================================================================
//  CONFIGURACIÓN DE LA TIENDA
//  Editá estos datos con la información real de contacto.
// =====================================================================
window.TIENDA_CONFIG = {
    nombre: 'TechStore',
    eslogan: 'Especialistas en Logitech: gaming, streaming y productividad',

    // URL base de la API. El frontend (Netlify) y la API (Hostinger) están en dominios distintos.
    // En la PC se usa la API local; publicado, la de Hostinger. Reemplazá el dominio por el real.
    apiUrl: 'https://tienda-api.emalderete.com/api/v1',

    moneda: { locale: 'es-AR', codigo: 'USD' },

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
    slides: [
        {
            titulo: 'Todo Logitech en un solo lugar',
            texto: 'Auriculares, micrófonos, parlantes y teclados originales. Mirá el catálogo y consultanos por lo que te interese.',
            boton: 'Ver catálogo', enlace: '#catalogo', icono: 'teclados',
            fondo: 'linear-gradient(120deg, #1a2a55 0%, #0f1115 70%)',
            imagen: '/img/slides/todo-logitech.jpg',
        },
        {
            titulo: 'Logitech G para gaming',
            texto: 'Auriculares inalámbricos con sonido envolvente y micrófono para jugar sin cables.',
            boton: 'Ver auriculares', enlace: 'categoria:auriculares', icono: 'auriculares',
            fondo: 'linear-gradient(120deg, #3a1f52 0%, #0f1115 70%)',
            imagen: '/img/slides/gaming.jpg',
        },
        {
            titulo: 'Tu voz, con calidad de estudio',
            texto: 'Micrófonos Yeti para streaming, podcasts y videollamadas.',
            boton: 'Ver micrófonos', enlace: 'categoria:microfonos', icono: 'microfonos',
            fondo: 'linear-gradient(120deg, #123f37 0%, #0f1115 70%)',
            imagen: '/img/slides/microfonos.jpg',
        },
    ],

    servicios: [
        { titulo: 'Asesoramiento Logitech', texto: '¿G Pro, G733 o G435? Te ayudamos a elegir el modelo justo para tu uso y presupuesto.' },
        { titulo: 'Configuración G HUB', texto: 'Te mostramos cómo configurar luces RGB, macros y ecualizador con el software de Logitech.' },
        { titulo: 'Envíos a todo el país', texto: 'Coordinamos el envío o el retiro por nuestro local una vez confirmada la compra.' },
        { titulo: 'Productos originales', texto: 'Todos los productos son nuevos, originales y cuentan con garantía del fabricante.' },
    ],
};
