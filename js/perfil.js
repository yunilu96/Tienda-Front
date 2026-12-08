// Perfil del cliente: datos de la cuenta, historial de compras y cierre de sesión
(async () => {
    const CONFIG = window.TIENDA_CONFIG;
    const { $, escapar, api, exigir, logout } = window.Sesion;

    const formatoPrecio = new Intl.NumberFormat(CONFIG.moneda.locale, { style: 'currency', currency: CONFIG.moneda.codigo });
    const formatoFecha = new Intl.DateTimeFormat(CONFIG.moneda.locale, { dateStyle: 'long' });
    const formatoFechaHora = new Intl.DateTimeFormat(CONFIG.moneda.locale, { dateStyle: 'medium', timeStyle: 'short' });
    const ESTADOS = { aprobado: 'Pagada', pendiente: 'Pendiente de pago', rechazado: 'Rechazada' };

    document.querySelectorAll('[data-nombre-tienda]').forEach((el) => { el.textContent = CONFIG.nombre; });
    document.title = `Mi perfil · ${CONFIG.nombre}`;

    const mostrarError = (mensaje) => {
        $('#cargando').classList.add('d-none');
        $('#error').textContent = mensaje;
        $('#error').classList.remove('d-none');
    };

    const renderCompras = (ordenes) => {
        if (!ordenes.length) {
            $('#compras').innerHTML = `
                <div class="text-center py-5 text-body-secondary">
                    <p class="h6 text-body">Todavía no hiciste compras</p>
                    <a class="btn btn-primary rounded-pill px-4 mt-2" href="index.html#catalogo">Ver catálogo</a>
                </div>`;
            return;
        }
        $('#compras').innerHTML = `<div class="d-flex flex-column gap-3">${ordenes.map((o) => `
            <article class="border rounded-3 p-3">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                    <div>
                        <span class="fw-semibold">Orden #${o.id}</span>
                        <span class="text-body-secondary small ms-2">${formatoFechaHora.format(new Date(o.created_at))}</span>
                    </div>
                    <span class="badge rounded-pill estado estado--${escapar(o.estado)}">${ESTADOS[o.estado] || escapar(o.estado)}</span>
                </div>
                <ul class="list-unstyled small mb-2">
                    ${o.items.map((i) => `
                        <li class="d-flex justify-content-between gap-3">
                            <span>${i.cantidad} × ${escapar(i.nombre)}</span>
                            <span class="text-body-secondary">${formatoPrecio.format(i.precio_unitario * i.cantidad)}</span>
                        </li>`).join('')}
                </ul>
                <div class="text-end fw-bold">Total ${formatoPrecio.format(o.total)}</div>
            </article>`).join('')}</div>`;
    };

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
            renderCompras(await api('/ordenes/mias'));
        } catch (error) {
            $('#compras').innerHTML = `<div class="alert alert-danger mb-0">${escapar(error.message)}</div>`;
        }
    } catch (error) {
        mostrarError(error.message);
    }
})();
