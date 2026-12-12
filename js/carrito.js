// =====================================================================
//  CARRITO DE COMPRAS
//  El carrito se guarda en la API (tabla carrito_items), no en el navegador:
//  no se pierde si se cierra la página o si el pago no se completa.
//  - Sin sesión: "Agregar al carrito" abre el login y el producto se agrega solo
//    después de iniciar sesión.
//  - El admin no compra: no ve el carrito.
//  - "Pagar" crea la orden y la preferencia en Mercado Pago (POST /pagos/checkout)
//    y lleva al checkout de Mercado Pago.
// =====================================================================
window.Carrito = (() => {
    const CONFIG = window.TIENDA_CONFIG;
    const { $, escapar, api, usuario, esAdmin, cargando, abrirLogin, renderMenu } = window.Sesion;

    const CLAVE_PENDIENTE = 'tienda_agregar_pendiente';
    const formatoPrecio = new Intl.NumberFormat(CONFIG.moneda.locale, { style: 'currency', currency: CONFIG.moneda.codigo });

    let iconoCategoria = () => '';
    let carrito = { items: [], total: 0 };
    let panel = null;

    // ---------- Utilidades ----------
    const numeros = (datos) => ({
        total: Number(datos.total),
        items: datos.items.map((i) => ({
            ...i, precio: Number(i.precio), subtotal: Number(i.subtotal), stock: Number(i.stock), cantidad: Number(i.cantidad),
        })),
    });
    const unidades = () => carrito.items.reduce((suma, i) => suma + i.cantidad, 0);

    const actualizarContador = (animar = false) => {
        const contador = $('#carrito-contador');
        const n = unidades();
        contador.textContent = n > 99 ? '99+' : n;
        contador.classList.toggle('d-none', n === 0);
        $('#btn-carrito').setAttribute('aria-label', n ? `Abrir carrito (${n} unidades)` : 'Abrir carrito');
        if (animar) {
            contador.classList.remove('salto');
            void contador.offsetWidth; // reinicia la animación
            contador.classList.add('salto');
        }
    };

    const mostrarError = (mensaje) => {
        $('#carrito-error').textContent = mensaje;
        $('#carrito-error').classList.toggle('d-none', !mensaje);
    };

    // La API rechazó el token (sesión vencida o iniciada en otro dispositivo): se pide login de nuevo
    const sesionCerrada = (error) => {
        if (error.status !== 401) return false;
        panel?.hide();
        carrito = { items: [], total: 0 };
        actualizarContador();
        renderMenu();
        abrirLogin('Tu sesión se cerró. Volvé a iniciar sesión para seguir comprando.');
        return true;
    };

    // ---------- Dibujo del panel ----------
    const miniatura = (i) => i.imagen
        ? `<div class="miniatura con-foto"><img src="${escapar(i.imagen)}" alt="" loading="lazy"></div>`
        : `<div class="miniatura">${iconoCategoria(i.categoria)}</div>`;

    const render = () => {
        const { items, total } = carrito;
        // disponible === false: el admin deshabilitó el producto después de que se agregó al carrito
        const hayNoDisponibles = items.some((i) => i.disponible === false);
        const hayFaltantes = items.some((i) => i.disponible !== false && i.sinStock);

        $('#carrito-items').innerHTML = items.length ? `
            ${hayNoDisponibles ? '<div class="alert alert-warning py-2 small">Hay productos que ya no están a la venta. Quitalos del carrito para poder pagar.</div>' : ''}
            ${hayFaltantes ? '<div class="alert alert-warning py-2 small">Algunos productos ya no tienen stock suficiente. Ajustá la cantidad para poder pagar.</div>' : ''}
            ${items.map((i) => `
                <article class="carrito-item${i.disponible === false ? ' carrito-item--no-disponible' : ''}" data-producto="${i.producto_id}">
                    ${miniatura(i)}
                    <div class="min-w-0">
                        <h3 class="h6 fw-semibold mb-1 text-truncate" title="${escapar(i.nombre)}">${escapar(i.nombre)}</h3>
                        <div class="small text-body-secondary mb-2">${formatoPrecio.format(i.precio)} c/u</div>
                        <div class="d-flex align-items-center gap-3">
                            ${i.disponible === false ? '' : `
                            <div class="cantidad" role="group" aria-label="Cantidad de ${escapar(i.nombre)}">
                                <button type="button" data-cambiar="-1" aria-label="Quitar una unidad">−</button>
                                <span>${i.cantidad}</span>
                                <button type="button" data-cambiar="1" aria-label="Agregar una unidad" ${i.cantidad >= i.stock ? 'disabled title="No hay más stock"' : ''}>+</button>
                            </div>`}
                            <button type="button" class="btn-quitar" data-quitar>Quitar</button>
                        </div>
                        ${i.disponible === false ? '<div class="small text-danger mt-1">Ya no está a la venta</div>'
                            : i.sinStock ? `<div class="small text-danger mt-1">Solo quedan ${i.stock} unidad${i.stock === 1 ? '' : 'es'}</div>` : ''}
                    </div>
                    <div class="fw-semibold text-end text-nowrap">${formatoPrecio.format(i.subtotal)}</div>
                </article>`).join('')}`
            : `<div class="text-center text-body-secondary py-5">
                   <p class="h6 text-body mb-1">Tu carrito está vacío</p>
                   <p class="small mb-3">Agregá productos desde el catálogo.</p>
                   <button type="button" class="btn btn-outline-secondary rounded-pill px-4" data-bs-dismiss="offcanvas">Ver catálogo</button>
               </div>`;

        $('#carrito-pie').classList.toggle('d-none', !items.length);
        $('#carrito-total').textContent = formatoPrecio.format(total);
        $('#btn-pagar').disabled = !items.length || hayFaltantes || hayNoDisponibles;
        $('#btn-vaciar').textContent = 'Vaciar carrito';
        delete $('#btn-vaciar').dataset.confirmar;
        actualizarContador();
    };

    // Aplica una respuesta de la API ({ items, total }) al carrito
    const aplicar = (datos, animar = false) => {
        carrito = numeros(datos);
        render();
        if (animar) actualizarContador(true);
    };

    const cargar = async () => {
        try {
            aplicar(await api('/carrito'));
        } catch (error) {
            if (!sesionCerrada(error)) mostrarError(error.message);
        }
    };

    // ---------- Acciones ----------
    const abrir = async () => {
        if (!usuario()) { abrirLogin('Iniciá sesión para ver tu carrito.'); return; }
        mostrarError('');
        panel.show();
        await cargar(); // refresca precios y stock actuales
    };

    // Agrega unidades. boton (opcional): el botón que se tocó, para mostrar el spinner
    const agregar = async (productoId, cantidad = 1, boton = null) => {
        if (!usuario()) {
            sessionStorage.setItem(CLAVE_PENDIENTE, JSON.stringify({ productoId, cantidad }));
            abrirLogin('Iniciá sesión para agregar productos al carrito.');
            return false;
        }
        if (boton) cargando(boton, true, 'Agregando...');
        try {
            aplicar(await api('/carrito', { metodo: 'POST', body: { productoId, cantidad } }), true);
            return true;
        } catch (error) {
            if (sesionCerrada(error)) {
                sessionStorage.setItem(CLAVE_PENDIENTE, JSON.stringify({ productoId, cantidad }));
                return false;
            }
            throw error; // el que llamó muestra el mensaje (ej. stock insuficiente)
        } finally {
            if (boton) cargando(boton, false);
        }
    };

    const conItemBloqueado = async (productoId, accion) => {
        const fila = $(`.carrito-item[data-producto="${productoId}"]`);
        fila?.classList.add('actualizando');
        mostrarError('');
        try {
            aplicar(await accion());
        } catch (error) {
            if (!sesionCerrada(error)) mostrarError(error.message);
            fila?.classList.remove('actualizando');
        }
    };

    const cambiarCantidad = (productoId, cantidad) => conItemBloqueado(productoId, () => (cantidad < 1
        ? api(`/carrito/${productoId}`, { metodo: 'DELETE' })
        : api(`/carrito/${productoId}`, { metodo: 'PUT', body: { cantidad } })));

    const quitar = (productoId) => conItemBloqueado(productoId, () => api(`/carrito/${productoId}`, { metodo: 'DELETE' }));

    // Pide confirmación con un segundo click (sin cuadros de diálogo del navegador)
    const vaciar = async (boton) => {
        if (!boton.dataset.confirmar) {
            boton.dataset.confirmar = '1';
            boton.textContent = '¿Seguro? Tocá de nuevo para vaciar';
            setTimeout(() => { if (boton.dataset.confirmar) { delete boton.dataset.confirmar; boton.textContent = 'Vaciar carrito'; } }, 4000);
            return;
        }
        cargando(boton, true, 'Vaciando...');
        try {
            aplicar(await api('/carrito', { metodo: 'DELETE' }));
        } catch (error) {
            if (!sesionCerrada(error)) mostrarError(error.message);
        } finally {
            cargando(boton, false);
        }
    };

    const pagar = async (boton) => {
        mostrarError('');
        cargando(boton, true, 'Conectando con Mercado Pago...');
        try {
            const { init_point: urlPago } = await api('/pagos/checkout', { metodo: 'POST' });
            location.href = urlPago; // el botón queda con el spinner hasta que cambia la página
        } catch (error) {
            cargando(boton, false);
            if (sesionCerrada(error)) return;
            mostrarError(error.message);
            if (error.status === 400) cargar(); // ej. stock insuficiente: se muestra el carrito actualizado
        }
    };

    // ---------- Inicio ----------
    // opciones.iconoCategoria(categoria): ícono SVG para los productos sin foto
    const init = async (opciones = {}) => {
        if (opciones.iconoCategoria) iconoCategoria = opciones.iconoCategoria;
        panel = new bootstrap.Offcanvas('#carrito');

        if (esAdmin()) { $('#zona-carrito').remove(); return; }

        $('#btn-carrito').addEventListener('click', (e) => { e.stopPropagation(); abrir(); });
        $('#btn-pagar').addEventListener('click', (e) => pagar(e.currentTarget));
        $('#btn-vaciar').addEventListener('click', (e) => vaciar(e.currentTarget));
        $('#carrito-items').addEventListener('click', (e) => {
            const fila = e.target.closest('.carrito-item');
            if (!fila) return;
            const productoId = Number(fila.dataset.producto);
            const item = carrito.items.find((i) => i.producto_id === productoId);
            const cambio = e.target.closest('[data-cambiar]');
            if (cambio) cambiarCantidad(productoId, item.cantidad + Number(cambio.dataset.cambiar));
            if (e.target.closest('[data-quitar]')) quitar(productoId);
        });

        // index.html#carrito (ej. "Volver al carrito" después de un pago fallido) abre el carrito
        const pidioCarrito = location.hash === '#carrito';
        if (pidioCarrito) history.replaceState(null, '', location.pathname);

        if (!usuario()) {
            if (pidioCarrito) abrirLogin('Iniciá sesión para ver tu carrito.');
            return;
        }
        await cargar();
        if (pidioCarrito) panel.show();

        // Volvió de iniciar sesión después de tocar "Agregar al carrito": se agrega ahora
        const pendiente = JSON.parse(sessionStorage.getItem(CLAVE_PENDIENTE) || 'null');
        sessionStorage.removeItem(CLAVE_PENDIENTE);
        if (pendiente) {
            panel.show();
            try {
                await agregar(pendiente.productoId, pendiente.cantidad);
            } catch (error) {
                mostrarError(error.message);
            }
        }
    };

    return { init, abrir, agregar };
})();
