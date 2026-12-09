// Resultado del pago: Mercado Pago vuelve a pago-exitoso.html, pago-fallido.html o
// pago-pendiente.html y agrega a la URL el payment_id (entre otros datos).
// La página NO confía en la URL: le pide a la API que consulte el pago a Mercado Pago
// (POST /pagos/confirmar). Si está aprobado, la API pasa la orden a "en preparación", descuenta el stock,
// vacía el carrito y manda los emails. Esto funciona aunque el webhook no llegue (ej. en local).
(async () => {
    const CONFIG = window.TIENDA_CONFIG;
    const { $, escapar, api, exigir } = window.Sesion;

    const formatoPrecio = new Intl.NumberFormat(CONFIG.moneda.locale, { style: 'currency', currency: CONFIG.moneda.codigo });
    const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const ICONOS = {
        ok: svg('<path d="M20 6 9 17l-5-5"/>'),
        pendiente: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
        error: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    };

    document.querySelectorAll('[data-nombre-tienda]').forEach((el) => { el.textContent = CONFIG.nombre; });

    const pagina = document.body.dataset.resultado; // exitoso | fallido | pendiente
    const parametros = new URLSearchParams(location.search);
    const paymentId = [parametros.get('payment_id'), parametros.get('collection_id')].find((v) => /^\d+$/.test(v || ''));

    const BOTONES = {
        compras: '<a class="btn btn-primary rounded-pill px-4" href="perfil.html">Ver mis compras</a>',
        seguir: '<a class="btn btn-outline-secondary rounded-pill px-4" href="index.html#catalogo">Seguir comprando</a>',
        carrito: '<a class="btn btn-primary rounded-pill px-4" href="index.html#carrito">Volver al carrito</a>',
    };

    const mostrar = ({ icono, titulo, texto, orden, botones }) => {
        $('#resultado').innerHTML = `
            <div class="text-center">
                <div class="resultado-pago__icono resultado-pago__icono--${icono}">${ICONOS[icono]}</div>
                <h1 class="h3 fw-bold mb-2">${escapar(titulo)}</h1>
                <p class="text-body-secondary mb-4">${texto}</p>
            </div>
            ${orden ? `
                <div class="border rounded-3 p-3 mb-4">
                    <div class="d-flex justify-content-between mb-2">
                        <span class="fw-semibold">Orden #${orden.id}</span>
                        <span class="text-body-secondary small">${orden.items.reduce((s, i) => s + i.cantidad, 0)} unidades</span>
                    </div>
                    <ul class="list-unstyled small mb-2">
                        ${orden.items.map((i) => `
                            <li class="d-flex justify-content-between gap-3">
                                <span>${i.cantidad} × ${escapar(i.nombre)}</span>
                                <span class="text-body-secondary">${formatoPrecio.format(i.precio_unitario * i.cantidad)}</span>
                            </li>`).join('')}
                    </ul>
                    <div class="text-end fw-bold">Total ${formatoPrecio.format(orden.total)}</div>
                </div>` : ''}
            <div class="d-flex flex-wrap justify-content-center gap-2">${botones.join('')}</div>`;
        document.title = `${titulo} · ${CONFIG.nombre}`;
    };

    // Lo que se muestra según el estado REAL de la orden (no según la página a la que volvió)
    const PANTALLAS = {
        en_preparacion: (orden) => ({
            icono: 'ok', titulo: '¡Gracias por tu compra!', orden,
            texto: 'El pago fue aprobado y ya estamos preparando tu pedido. Te enviamos un email con el detalle; podés seguir su estado en "Mis compras".',
            botones: [BOTONES.compras, BOTONES.seguir],
        }),
        // Si se vuelve a abrir la página más tarde, la orden puede estar en otro estado
        despachado: (orden) => ({
            icono: 'ok', titulo: 'Tu pedido ya fue despachado', orden,
            texto: 'El pago fue aprobado y tu pedido ya está en camino.',
            botones: [BOTONES.compras, BOTONES.seguir],
        }),
        entregado: (orden) => ({
            icono: 'ok', titulo: 'Tu pedido ya fue entregado', orden,
            texto: '¡Gracias por tu compra! Esperamos que lo disfrutes.',
            botones: [BOTONES.compras, BOTONES.seguir],
        }),
        cancelado: (orden) => ({
            icono: 'error', titulo: 'Este pedido está cancelado', orden,
            texto: 'Si querés comprar estos productos, agregalos de nuevo al carrito.',
            botones: [BOTONES.compras, BOTONES.seguir],
        }),
        pendiente: (orden) => ({
            icono: 'pendiente', titulo: 'Tu pago está pendiente', orden,
            texto: 'Mercado Pago todavía está procesando el pago. Cuando se acredite, la compra aparece como pagada en "Mis compras" y te llega un email.',
            botones: [BOTONES.compras, BOTONES.seguir],
        }),
        rechazado: (orden) => ({
            icono: 'error', titulo: 'El pago fue rechazado', orden,
            texto: 'No se realizó ningún cobro. Tus productos siguen en el carrito: podés intentar de nuevo con otro medio de pago.',
            botones: [BOTONES.carrito, BOTONES.seguir],
        }),
    };

    // Sin payment_id (ej. se canceló en Mercado Pago antes de pagar)
    const sinPago = {
        fallido: {
            icono: 'error', titulo: 'El pago no se completó',
            texto: 'No se realizó ningún cobro. Tus productos siguen en el carrito para cuando quieras intentar de nuevo.',
            botones: [BOTONES.carrito, BOTONES.seguir],
        },
        pendiente: {
            icono: 'pendiente', titulo: 'Tu pago está pendiente',
            texto: 'Cuando Mercado Pago acredite el pago, la compra aparece como pagada en "Mis compras".',
            botones: [BOTONES.compras, BOTONES.seguir],
        },
        exitoso: {
            icono: 'pendiente', titulo: 'No pudimos verificar el pago',
            texto: 'Si pagaste, la compra se va a confirmar en unos minutos. Revisá "Mis compras" más tarde.',
            botones: [BOTONES.compras, BOTONES.seguir],
        },
    };

    try {
        // Hace falta la sesión para confirmar el pago. Sin sesión, va al login y vuelve acá (con el payment_id)
        const usuario = await exigir();
        if (!usuario) return;

        if (!paymentId) { mostrar(sinPago[pagina] || sinPago.exitoso); return; }

        const orden = await api('/pagos/confirmar', { metodo: 'POST', body: { paymentId } });
        orden.total = Number(orden.total);
        orden.items = orden.items.map((i) => ({ ...i, cantidad: Number(i.cantidad), precio_unitario: Number(i.precio_unitario) }));
        mostrar((PANTALLAS[orden.estado] || PANTALLAS.pendiente)(orden));
    } catch (error) {
        mostrar({
            ...(sinPago[pagina] || sinPago.exitoso),
            texto: `${escapar(error.message)}. Si pagaste, la compra se va a confirmar en unos minutos: revisá "Mis compras".`,
        });
    }
})();
