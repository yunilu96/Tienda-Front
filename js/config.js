// =====================================================================
//  CONFIGURACIÓN DE LA TIENDA
//  Editá estos datos con la información real de contacto.
// =====================================================================
window.TIENDA_CONFIG = {
    nombre: 'TechStore',
    eslogan: 'Tecnología para jugar, crear y trabajar',

    // URL base de la API. El frontend (Netlify) y la API (Hostinger) están en dominios distintos.
    // En la PC se usa la API local; publicado, la de Hostinger. Reemplazá el dominio por el real.
    apiUrl: ['localhost', '127.0.0.1'].includes(location.hostname)
        ? 'https://tienda-api.emalderete.com/api/v1'
        : 'http://localhost:3000/api/v1',

    moneda: { locale: 'es-AR', codigo: 'USD' },

    contacto: {
        // Número en formato internacional, sin "+" ni espacios. Ej: 5493511234567
        whatsapp: '5490000000000',
        email: 'contacto@techstore.com',
        instagram: 'techstore',          // usuario sin "@"
        facebook: 'techstore',           // página sin la URL
        horario: 'Lunes a viernes de 9 a 18 h · Sábados de 9 a 13 h',
        ubicacion: 'Córdoba, Argentina',
    },

    // Slides del carrusel principal. "icono" es una categoría; "enlace" puede ser
    // "#catalogo", "#contacto" o "categoria:<nombre>" para filtrar el catálogo.
    slides: [
        {
            titulo: 'Tecnología para jugar, crear y trabajar',
            texto: 'Mirá el catálogo y consultanos por lo que te interese. Respondemos por WhatsApp, email o redes.',
            boton: 'Ver catálogo', enlace: '#catalogo', icono: 'monitores',
            fondo: 'linear-gradient(120deg, #1a2a55 0%, #0f1115 70%)',
        },
        {
            titulo: 'Sonido que se siente',
            texto: 'Auriculares, micrófonos y parlantes de las mejores marcas para gaming y streaming.',
            boton: 'Ver auriculares', enlace: 'categoria:auriculares', icono: 'auriculares',
            fondo: 'linear-gradient(120deg, #3a1f52 0%, #0f1115 70%)',
        },
        {
            titulo: 'Armá tu PC a medida',
            texto: 'Te asesoramos para elegir placa madre, periféricos y monitor según tu presupuesto.',
            boton: 'Pedir asesoramiento', enlace: '#contacto', icono: 'placas-madre',
            fondo: 'linear-gradient(120deg, #123f37 0%, #0f1115 70%)',
        },
    ],

    servicios: [
        { titulo: 'Armado de PC a medida', texto: 'Te ayudamos a elegir componentes compatibles según tu presupuesto y uso.' },
        { titulo: 'Asesoramiento gratuito', texto: '¿No sabés qué monitor o auricular te conviene? Escribinos y te orientamos.' },
        { titulo: 'Envíos a todo el país', texto: 'Coordinamos el envío o el retiro por nuestro local una vez confirmada la compra.' },
        { titulo: 'Garantía oficial', texto: 'Todos los productos son nuevos, originales y cuentan con garantía.' },
    ],
};
