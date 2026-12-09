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
    };
    let ordenes = [];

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
                ${CANCELABLES.includes(o.estado) ? `
                    <div class="text-end mt-2">
                        <button class="btn btn-sm btn-outline-danger" type="button" data-cancelar="${o.id}">Cancelar pedido</button>
                    </div>
                    <div class="alert alert-danger py-2 small mt-2 mb-0 d-none" data-error-orden="${o.id}"></div>` : ''}
            </article>`).join('')}</div>`;
    };

    // Cancelar un pedido sin pagar: pide un segundo click para confirmar (sin diálogos del navegador)
    $('#compras').addEventListener('click', async (e) => {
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
