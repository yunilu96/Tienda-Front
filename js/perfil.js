// Perfil del cliente: datos de la cuenta, historial de compras y cierre de sesión
(async () => {
    const CONFIG = window.TIENDA_CONFIG;
    const { $, escapar, api, exigir, logout, cargando, badgeEstado } = window.Sesion;

    const formatoPrecio = new Intl.NumberFormat(CONFIG.moneda.locale, { style: 'currency', currency: CONFIG.moneda.codigo });
    const formatoFecha = new Intl.DateTimeFormat(CONFIG.moneda.locale, { dateStyle: 'long' });
    const formatoFechaHora = new Intl.DateTimeFormat(CONFIG.moneda.locale, { dateStyle: 'medium', timeStyle: 'short' });
    // El cliente puede cancelar lo que todavía no pagó
    const CANCELABLES = ['pendiente', 'rechazado'];
    const AYUDA = {
        pendiente: 'Todavía no recibimos el pago. Si no vas a pagarlo, podés cancelarlo.',
        rechazado: 'Mercado Pago rechazó el pago. Podés volver a intentarlo desde el carrito o cancelar el pedido.',
        en_preparacion: 'Pago recibido: estamos preparando tu pedido.',
        despachado: '¡Tu pedido ya está en camino!',
        entregado: '¡Pedido entregado! Gracias por tu compra.',
    };
    let ordenes = [];

    // ---------- Simulación del envío (proyecto de muestra) ----------
    // Un pedido despachado tarda ENVIO_MS en "llegar" mientras la página está abierta.
    // Si se cierra o se recarga, el viaje vuelve a empezar. Al llegar, la API lo marca como entregado.
    const ENVIO_MS = 45000;
    const envios = new Map(); // id del pedido → { inicio, estado: 'viajando' | 'avisando' | 'error' }
    let animacion = null;
    const ICONO_CAMION = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M0 3.5A1.5 1.5 0 0 1 1.5 2h9A1.5 1.5 0 0 1 12 3.5V5h1.02a1.5 1.5 0 0 1 1.17.563l1.481 1.85a1.5 1.5 0 0 1 .329.938V10.5a1.5 1.5 0 0 1-1.5 1.5H14a2 2 0 1 1-4 0H5a2 2 0 1 1-3.998-.085A1.5 1.5 0 0 1 0 10.5zm1.294 7.456A2 2 0 0 1 4.732 11h5.536a2 2 0 0 1 .732-.732V3.5a.5.5 0 0 0-.5-.5h-9a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .294.456M12 10a2 2 0 0 1 1.732 1h.768a.5.5 0 0 0 .5-.5V8.35a.5.5 0 0 0-.11-.312l-1.48-1.85A.5.5 0 0 0 13.02 6H12zm-9 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2m9 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2"/></svg>`;

    // completo: la barra llena de un pedido ya entregado (se muestra solo en el más reciente)
    const htmlEnvio = (o, completo = false) => `
        <div class="envio mt-3${completo ? ' envio--completo' : ''}" ${completo ? '' : `data-envio="${o.id}"`}>
            <div class="envio__pista" role="progressbar" aria-label="Envío del pedido #${o.id}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${completo ? 100 : 0}">
                <div class="envio__barra"></div>
                <div class="envio__camion">${ICONO_CAMION}</div>
            </div>
            <div class="d-flex justify-content-between small text-body-secondary mt-1">
                <span>Despachado</span>
                <span data-envio-texto aria-live="polite">${completo ? 'Entregado' : 'En camino'}</span>
                <span>Tu casa</span>
            </div>
        </div>`;

    const avisarEntrega = async (id) => {
        const envio = envios.get(id);
        envio.estado = 'avisando';
        try {
            const actualizada = await api(`/ordenes/${id}/entregar`, { metodo: 'POST' });
            envios.delete(id);
            ordenes = ordenes.map((o) => (o.id === id ? { ...o, estado: actualizada.estado } : o));
            renderCompras();
        } catch (error) {
            if (error.status === 401) { location.replace('index.html#ingresar'); return; }
            envio.estado = 'error';
            const texto = $(`[data-envio="${id}"] [data-envio-texto]`);
            if (texto) texto.innerHTML = `${escapar(error.message)} <button class="btn btn-link btn-sm p-0 align-baseline" type="button" data-reintentar-entrega="${id}">Reintentar</button>`;
        }
    };

    // Un solo ciclo de animación mueve todas las barras visibles
    const animarEnvios = () => {
        const ahora = performance.now();
        envios.forEach((envio, id) => {
            const progreso = Math.min(1, (ahora - envio.inicio) / ENVIO_MS);
            const caja = $(`[data-envio="${id}"]`);
            if (caja && envio.estado === 'viajando') {
                caja.style.setProperty('--progreso', progreso);
                const porcentaje = Math.round(progreso * 100);
                const pista = caja.querySelector('[role="progressbar"]');
                if (pista.getAttribute('aria-valuenow') !== String(porcentaje)) pista.setAttribute('aria-valuenow', porcentaje);
                const segundos = Math.ceil((ENVIO_MS - (ahora - envio.inicio)) / 1000);
                caja.querySelector('[data-envio-texto]').textContent = progreso < 1 ? `Llega en ${segundos} s` : 'Llegando...';
            }
            if (progreso >= 1 && envio.estado === 'viajando') avisarEntrega(id);
        });
        animacion = [...envios.values()].some((e) => e.estado === 'viajando') ? requestAnimationFrame(animarEnvios) : null;
    };

    // Arranca el viaje de los pedidos despachados que todavía no lo empezaron en esta visita
    const iniciarEnvios = () => {
        ordenes.filter((o) => o.estado === 'despachado' && !envios.has(o.id))
            .forEach((o) => envios.set(o.id, { inicio: performance.now(), estado: 'viajando' }));
        if (!animacion && envios.size) animacion = requestAnimationFrame(animarEnvios);
    };

    document.querySelectorAll('[data-nombre-tienda]').forEach((el) => { el.textContent = CONFIG.nombre; });
    document.title = `Mi perfil · ${CONFIG.nombre}`;

    const mostrarError = (mensaje) => {
        $('#cargando').classList.add('d-none');
        $('#error').textContent = mensaje;
        $('#error').classList.remove('d-none');
    };

    // aviso (opcional): mensaje que se muestra arriba de la lista
    const renderCompras = (aviso = '') => {
        if (!ordenes.length) {
            $('#compras').innerHTML = `
                <div class="text-center py-5 text-body-secondary">
                    <p class="h6 text-body">Todavía no hiciste compras</p>
                    <a class="btn btn-primary rounded-pill px-4 mt-2" href="index.html#catalogo">Ver catálogo</a>
                </div>`;
            return;
        }
        // Solo el pedido entregado más reciente conserva la barra completa
        const ultimoEntregado = Math.max(0, ...ordenes.filter((o) => o.estado === 'entregado').map((o) => o.id));
        $('#compras').innerHTML = `${aviso ? `<div class="alert alert-warning py-2 small">${escapar(aviso)}</div>` : ''}
            <div class="d-flex flex-column gap-3">${ordenes.map((o) => `
            <article class="border rounded-3 p-3">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                    <div>
                        <span class="fw-semibold">Orden #${o.id}</span>
                        <span class="text-body-secondary small ms-2">${formatoFechaHora.format(new Date(o.created_at))}</span>
                    </div>
                    ${badgeEstado(o.estado)}
                </div>
                <ul class="list-unstyled small mb-2">
                    ${o.items.map((i) => `
                        <li class="d-flex justify-content-between gap-3">
                            <span>${i.cantidad} × ${escapar(i.nombre)}</span>
                            <span class="text-body-secondary">${formatoPrecio.format(i.precio_unitario * i.cantidad)}</span>
                        </li>`).join('')}
                </ul>
                <div class="d-flex flex-wrap justify-content-between align-items-end gap-2">
                    <div class="small text-body-secondary">${AYUDA[o.estado] || ''}</div>
                    <div class="fw-bold ms-auto">Total ${formatoPrecio.format(o.total)}</div>
                </div>
                ${o.estado === 'despachado' ? htmlEnvio(o) : ''}
                ${o.id === ultimoEntregado ? htmlEnvio(o, true) : ''}
                ${CANCELABLES.includes(o.estado) ? `
                    <div class="text-end mt-2">
                        <button class="btn btn-sm btn-outline-danger" type="button" data-cancelar="${o.id}">Cancelar pedido</button>
                    </div>
                    <div class="alert alert-danger py-2 small mt-2 mb-0 d-none" data-error-orden="${o.id}"></div>` : ''}
            </article>`).join('')}</div>`;
        iniciarEnvios();
    };

    // Cancelar un pedido sin pagar: pide un segundo click para confirmar (sin diálogos del navegador)
    $('#compras').addEventListener('click', async (e) => {
        const reintentar = e.target.closest('[data-reintentar-entrega]');
        if (reintentar) { avisarEntrega(Number(reintentar.dataset.reintentarEntrega)); return; }
        const boton = e.target.closest('[data-cancelar]');
        if (!boton) return;
        const id = Number(boton.dataset.cancelar);
        if (!boton.dataset.confirmar) {
            boton.dataset.confirmar = '1';
            boton.textContent = '¿Seguro? Tocá de nuevo para cancelar';
            setTimeout(() => { if (boton.isConnected && boton.dataset.confirmar) { delete boton.dataset.confirmar; boton.textContent = 'Cancelar pedido'; } }, 4000);
            return;
        }
        cargando(boton, true, 'Cancelando...');
        try {
            const actualizada = await api(`/ordenes/${id}/cancelar`, { metodo: 'POST' });
            ordenes = ordenes.map((o) => (o.id === id ? { ...o, estado: actualizada.estado } : o));
            renderCompras();
        } catch (error) {
            if (error.status === 401) { location.replace('index.html#ingresar'); return; }
            cargando(boton, false);
            delete boton.dataset.confirmar;
            boton.textContent = 'Cancelar pedido';
            const caja = $(`[data-error-orden="${id}"]`);
            caja.textContent = error.message;
            caja.classList.remove('d-none');
            // 409: el estado cambió (ej. se acreditó el pago): se recarga la lista
            if (error.status === 409) {
                try { ordenes = await api('/ordenes/mias'); } catch { /* se deja la lista como estaba */ }
                renderCompras(`Pedido #${id}: ${error.message}`);
            }
        }
    });

    $('#btn-logout').addEventListener('click', (e) => {
        e.currentTarget.disabled = true;
        logout();
    });

    try {
        const usuario = await exigir('cliente'); // sin sesión vuelve a la tienda; el admin va a su panel
        if (!usuario) return;

        $('#avatar').textContent = usuario.nombre.trim().charAt(0).toUpperCase();
        $('#nombre').textContent = usuario.nombre;
        $('#email').textContent = usuario.email;
        $('#desde').textContent = formatoFecha.format(new Date(usuario.created_at));
        $('#compras').innerHTML = '<div class="text-body-secondary small">Cargando compras...</div>';
        $('#cargando').classList.add('d-none');
        $('#contenido').classList.remove('d-none');

        try {
            ordenes = await api('/ordenes/mias');
            renderCompras();
        } catch (error) {
            $('#compras').innerHTML = `<div class="alert alert-danger mb-0">${escapar(error.message)}</div>`;
        }
    } catch (error) {
        mostrarError(error.message);
    }
})();
