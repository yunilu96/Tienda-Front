// Panel del administrador: lista de productos con alta, edición y baja
(async () => {
    const CONFIG = window.TIENDA_CONFIG;
    const { $, escapar, api, exigir, logout, cargando, ESTADOS_ORDEN, badgeEstado } = window.Sesion;

    const formatoPrecio = new Intl.NumberFormat(CONFIG.moneda.locale, { style: 'currency', currency: CONFIG.moneda.codigo });
    const ICONO_IMAGEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>';
    const NOMBRES_CATEGORIA = {
        auriculares: 'Auriculares', microfonos: 'Micrófonos', parlantes: 'Parlantes', monitores: 'Monitores',
        'placas-madre': 'Placas madre', teclados: 'Teclados', mouses: 'Mouses',
    };
    const nombreCategoria = (c) => NOMBRES_CATEGORIA[c] || c;

    const estado = { productos: [], categorias: [], busqueda: '', editando: null, eliminando: null };

    // backdrop 'static': mientras se guarda, un click afuera no cierra el modal
    const modalProducto = new bootstrap.Modal('#modalProducto', { backdrop: 'static' });
    const modalEliminar = new bootstrap.Modal('#modalEliminar', { backdrop: 'static' });
    const modalEstado = new bootstrap.Modal('#modalEstado', { backdrop: 'static' });

    // Mientras se procesa un pedido: spinner en el botón y el resto del modal bloqueado
    // (campos, Cancelar, la X y la tecla Escape)
    const procesando = (modalEl, boton, activo, texto) => {
        if ((modalEl.dataset.ocupado === '1') === activo) return; // ya está en ese estado
        modalEl.dataset.ocupado = activo ? '1' : '';
        cargando(boton, activo, texto);
        modalEl.querySelectorAll('input, select, [data-bs-dismiss]').forEach((el) => {
            if (activo) { el.dataset.estabaDeshabilitado = el.disabled; el.disabled = true; }
            else { el.disabled = el.dataset.estabaDeshabilitado === 'true'; delete el.dataset.estabaDeshabilitado; }
        });
    };
    // Mientras está ocupado, el modal no se cierra (ni con Escape)
    ['#modalProducto', '#modalEliminar', '#modalEstado'].forEach((sel) =>
        $(sel).addEventListener('hide.bs.modal', (e) => { if ($(sel).dataset.ocupado === '1') e.preventDefault(); }));
    const aviso = new bootstrap.Toast('#aviso', { delay: 3500 });

    const avisar = (texto, tipo = 'success') => {
        $('#aviso').className = `toast align-items-center border-0 text-bg-${tipo}`;
        $('#aviso-texto').textContent = texto;
        aviso.show();
    };

    // Si la sesión se cerró (401) o el usuario dejó de ser admin (403), vuelve a la tienda
    const manejarError = (error, caja) => {
        if (error.status === 401) { location.replace('index.html#ingresar'); return; }
        if (error.status === 403) { location.replace('index.html'); return; }
        caja.textContent = error.message;
        caja.classList.remove('d-none');
    };

    // ---------- Tabla ----------
    const miniatura = (p) => p.imagen
        ? `<div class="miniatura con-foto"><img src="${escapar(p.imagen)}" alt="" loading="lazy"></div>`
        : `<div class="miniatura">${ICONO_IMAGEN}</div>`;

    const stockBadge = (stock) => {
        if (stock <= 0) return '<span class="badge rounded-pill stock stock--sin">Sin stock</span>';
        if (stock <= 3) return `<span class="badge rounded-pill stock stock--poco">${stock}</span>`;
        return `<span class="badge rounded-pill stock stock--ok">${stock}</span>`;
    };

    // Estrella para destacar el producto en el carrusel de la home
    const ICONO_ESTRELLA = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.84 5.76 6.36.92-4.6 4.49 1.08 6.33L12 17.31l-5.68 2.99 1.08-6.33-4.6-4.49 6.36-.92z" stroke-linejoin="round" stroke-width="1.6"/></svg>';
    const botonEstrella = (p) => `
        <button class="btn btn-link p-0 estrella${p.destacado ? ' estrella--activa' : ''}" type="button" data-destacar="${p.id}"
            aria-pressed="${p.destacado}" aria-label="${p.destacado ? 'Quitar de destacados' : 'Destacar'}: ${escapar(p.nombre)}"
            title="${p.destacado ? 'Destacado en la home (click para quitarlo)' : 'Destacar en la home'}">${ICONO_ESTRELLA}</button>`;

    const renderTabla = () => {
        const termino = estado.busqueda.trim().toLowerCase();
        const lista = estado.productos.filter((p) => !termino ||
            p.nombre.toLowerCase().includes(termino) || nombreCategoria(p.categoria).toLowerCase().includes(termino));

        const destacados = estado.productos.filter((p) => p.destacado).length;
        const deshabilitados = estado.productos.filter((p) => !p.activo).length;
        $('#contador').textContent = `${estado.productos.length} producto${estado.productos.length === 1 ? '' : 's'} en el catálogo · ${destacados} destacado${destacados === 1 ? '' : 's'} en la home`
            + (deshabilitados ? ` · ${deshabilitados} deshabilitado${deshabilitados === 1 ? '' : 's'}` : '');
        $('#tabla').innerHTML = lista.length ? lista.map((p) => `
            <tr class="${p.activo ? '' : 'fila-inactiva'}">
                <td class="ps-3">
                    <div class="d-flex align-items-center gap-3">
                        ${miniatura(p)}
                        <div>
                            <div class="fw-semibold d-flex align-items-center gap-2">${escapar(p.nombre)} ${botonEstrella(p)}</div>
                            <div class="text-body-secondary small">#${p.id}${p.activo ? '' : ' · <span class="badge rounded-pill text-bg-secondary">Deshabilitado</span>'}</div>
                        </div>
                    </div>
                </td>
                <td>${escapar(nombreCategoria(p.categoria))}</td>
                <td class="text-end text-nowrap">${formatoPrecio.format(p.precio)}</td>
                <td class="text-end">${stockBadge(p.stock)}</td>
                <td class="text-end pe-3 text-nowrap">
                    <button class="btn btn-sm btn-outline-secondary" type="button" data-editar="${p.id}">Editar</button>
                    <button class="btn btn-sm ${p.activo ? 'btn-outline-warning' : 'btn-outline-success'}" type="button" data-activar="${p.id}"
                        title="${p.activo ? 'Ocultarlo de la tienda sin perder su historial' : 'Volver a mostrarlo y venderlo en la tienda'}">${p.activo ? 'Deshabilitar' : 'Habilitar'}</button>
                    <button class="btn btn-sm btn-outline-danger" type="button" data-eliminar="${p.id}">Eliminar</button>
                </td>
            </tr>`).join('')
            : `<tr><td colspan="5" class="text-center text-body-secondary py-5">${estado.productos.length ? 'No hay productos que coincidan con la búsqueda' : 'Todavía no hay productos. Creá el primero.'}</td></tr>`;
    };

    const cargarProductos = async () => {
        // /productos/todos incluye los deshabilitados (solo el admin puede pedirlo)
        const productos = await api('/productos/todos');
        estado.productos = productos.map((p) => ({
            ...p, precio: Number(p.precio), stock: Number(p.stock), destacado: Boolean(p.destacado), activo: Boolean(p.activo),
        }));
        renderTabla();
    };

    // ---------- Formulario (crear / editar) ----------
    const form = $('#form-producto');

    const actualizarVista = () => {
        const archivo = $('#p-archivo').files[0];
        const ruta = $('#p-ruta').value.trim();
        const quitar = $('#p-quitar').checked;
        const src = archivo ? URL.createObjectURL(archivo) : (!quitar && ruta) || '';
        $('#p-vista').classList.toggle('d-none', !src);
        if (src) $('#p-vista').src = src;
        else $('#p-vista').removeAttribute('src');
    };

    const abrirFormulario = (producto = null) => {
        estado.editando = producto;
        form.reset();
        form.classList.remove('was-validated');
        $('#form-error').classList.add('d-none');
        $('#modal-titulo').textContent = producto ? 'Editar producto' : 'Nuevo producto';
        $('#btn-guardar').textContent = producto ? 'Guardar cambios' : 'Crear producto';

        // Las categorías salen de la API. Si el producto tiene una que ya no figura, se agrega igual para no perderla
        const categorias = producto && !estado.categorias.includes(producto.categoria)
            ? [...estado.categorias, producto.categoria]
            : estado.categorias;
        $('#p-categoria').innerHTML = categorias.map((c) =>
            `<option value="${escapar(c)}">${escapar(nombreCategoria(c))}</option>`).join('');

        if (producto) {
            form.nombre.value = producto.nombre;
            form.categoria.value = producto.categoria;
            form.precio.value = producto.precio;
            form.stock.value = producto.stock;
            form.ruta.value = producto.imagen || '';
        }
        $('#p-quitar-grupo').classList.toggle('d-none', !producto?.imagen);
        actualizarVista();
        modalProducto.show();
    };

    // Arma el pedido: con archivo se manda como formulario (multipart); sin archivo, como JSON
    const datosDelFormulario = () => {
        const datos = {
            nombre: form.nombre.value.trim(),
            categoria: form.categoria.value,
            precio: Number(form.precio.value),
            stock: Number(form.stock.value),
        };
        const archivo = $('#p-archivo').files[0];
        if (archivo) {
            const fd = new FormData();
            Object.entries(datos).forEach(([k, v]) => fd.append(k, v));
            fd.append('imagen', archivo);
            return fd;
        }

        const ruta = form.ruta.value.trim();
        const actual = estado.editando?.imagen || '';
        if ($('#p-quitar').checked) datos.imagen = null;
        else if (!estado.editando) { if (ruta) datos.imagen = ruta; }
        else if (ruta !== actual) datos.imagen = ruta || null;
        // Editando sin tocar la imagen: no se manda y la API conserva la actual
        return datos;
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        form.classList.add('was-validated');
        if (!form.checkValidity()) return;

        const archivo = $('#p-archivo').files[0];
        if (archivo && archivo.size > 2 * 1024 * 1024) {
            $('#form-error').textContent = 'La imagen no puede superar los 2 MB';
            $('#form-error').classList.remove('d-none');
            return;
        }

        const boton = $('#btn-guardar');
        const editando = estado.editando;
        procesando($('#modalProducto'), boton, true, archivo ? 'Subiendo imagen...' : 'Guardando...');
        $('#form-error').classList.add('d-none');
        try {
            await api(editando ? `/productos/${editando.id}` : '/productos', {
                metodo: editando ? 'PUT' : 'POST',
                body: datosDelFormulario(),
            });
            procesando($('#modalProducto'), boton, false);
            modalProducto.hide();
            avisar(editando ? 'Producto actualizado' : 'Producto creado');
            await cargarProductos();
        } catch (error) {
            manejarError(error, $('#form-error'));
        } finally {
            procesando($('#modalProducto'), boton, false);
        }
    });

    $('#p-archivo').addEventListener('change', actualizarVista);
    $('#p-ruta').addEventListener('input', actualizarVista);
    $('#p-quitar').addEventListener('change', (e) => {
        $('#p-archivo').disabled = e.target.checked;
        $('#p-ruta').disabled = e.target.checked;
        actualizarVista();
    });
    // Al cerrar el modal se reactivan los campos de imagen
    $('#modalProducto').addEventListener('hidden.bs.modal', () => {
        $('#p-archivo').disabled = false;
        $('#p-ruta').disabled = false;
    });

    // ---------- Eliminar ----------
    // Un producto que ya está en pedidos no se borra (se perdería el historial): se ofrece deshabilitarlo
    const abrirEliminar = (producto) => {
        const conPedidos = pedidos.lista.filter((o) => o.items.some((i) => i.producto_id === producto.id)).length;
        estado.eliminando = { producto, deshabilitar: conPedidos > 0 };
        const boton = $('#btn-confirmar-eliminar');
        $('#eliminar-error').classList.add('d-none');
        $('#eliminar-pedidos').classList.add('d-none');

        if (conPedidos) {
            $('#eliminar-titulo').textContent = 'No se puede eliminar';
            $('#eliminar-texto').innerHTML = `<strong>${escapar(producto.nombre)}</strong> está en ${conPedidos} pedido${conPedidos === 1 ? '' : 's'} y borrarlo dejaría ese historial incompleto.`;
            $('#eliminar-pedidos').textContent = producto.activo
                ? 'Podés deshabilitarlo: deja de verse y de venderse en la tienda, y lo volvés a habilitar cuando quieras.'
                : 'Ya está deshabilitado, así que no aparece en la tienda.';
            $('#eliminar-pedidos').classList.remove('d-none');
            boton.textContent = 'Deshabilitar';
            boton.className = 'btn btn-warning';
            boton.classList.toggle('d-none', !producto.activo);
        } else {
            $('#eliminar-titulo').textContent = 'Eliminar producto';
            $('#eliminar-texto').innerHTML = `¿Seguro que querés eliminar <strong>${escapar(producto.nombre)}</strong>? No se puede deshacer.`;
            boton.textContent = 'Eliminar';
            boton.className = 'btn btn-danger';
        }
        modalEliminar.show();
    };

    $('#btn-confirmar-eliminar').addEventListener('click', async (e) => {
        const boton = e.currentTarget;
        const { producto, deshabilitar } = estado.eliminando;
        procesando($('#modalEliminar'), boton, true, deshabilitar ? 'Deshabilitando...' : 'Eliminando...');
        try {
            if (deshabilitar) await api(`/productos/${producto.id}/activo`, { metodo: 'PATCH', body: { activo: false } });
            else await api(`/productos/${producto.id}`, { metodo: 'DELETE' });
            procesando($('#modalEliminar'), boton, false);
            modalEliminar.hide();
            avisar(deshabilitar ? `"${producto.nombre}" deshabilitado` : 'Producto eliminado');
            await cargarProductos();
        } catch (error) {
            manejarError(error, $('#eliminar-error'));
        } finally {
            procesando($('#modalEliminar'), boton, false);
        }
    });

    // ---------- Eventos generales ----------
    // Habilitar / deshabilitar: igual que la estrella, cambia al instante y vuelve atrás si la API falla
    const alternarActivo = async (producto) => {
        const activo = !producto.activo;
        producto.activo = activo;
        renderTabla();
        try {
            await api(`/productos/${producto.id}/activo`, { metodo: 'PATCH', body: { activo } });
            avisar(activo ? `"${producto.nombre}" vuelve a estar a la venta` : `"${producto.nombre}" deshabilitado: ya no se muestra en la tienda`);
        } catch (error) {
            if (error.status === 401 || error.status === 403) { manejarError(error); return; }
            producto.activo = !activo;
            renderTabla();
            avisar(error.message, 'danger');
        }
    };

    // Destacar: la estrella cambia al instante y vuelve atrás si la API falla
    const alternarDestacado = async (producto) => {
        const destacado = !producto.destacado;
        producto.destacado = destacado;
        renderTabla();
        try {
            await api(`/productos/${producto.id}/destacado`, { metodo: 'PATCH', body: { destacado } });
            avisar(destacado ? `"${producto.nombre}" ahora es destacado` : `"${producto.nombre}" ya no es destacado`);
        } catch (error) {
            if (error.status === 401 || error.status === 403) { manejarError(error); return; }
            producto.destacado = !destacado;
            renderTabla();
            avisar(error.message, 'danger');
        }
    };

    $('#tabla').addEventListener('click', (e) => {
        const estrella = e.target.closest('[data-destacar]');
        if (estrella) {
            const producto = estado.productos.find((p) => p.id === Number(estrella.dataset.destacar));
            if (producto) alternarDestacado(producto);
            return;
        }
        const editar = e.target.closest('[data-editar]');
        const activar = e.target.closest('[data-activar]');
        const eliminar = e.target.closest('[data-eliminar]');
        const buscar = (id) => estado.productos.find((p) => p.id === Number(id));
        if (editar) abrirFormulario(buscar(editar.dataset.editar));
        if (activar) alternarActivo(buscar(activar.dataset.activar));
        if (eliminar) abrirEliminar(buscar(eliminar.dataset.eliminar));
    });
    $('#buscador').addEventListener('input', (e) => { estado.busqueda = e.target.value; renderTabla(); });
    $('#btn-nuevo').addEventListener('click', () => abrirFormulario());
    $('#btn-logout').addEventListener('click', (e) => { e.currentTarget.disabled = true; logout(); });

    // ---------- Pedidos ----------
    const formatoFechaHora = new Intl.DateTimeFormat(CONFIG.moneda.locale, { dateStyle: 'medium', timeStyle: 'short' });
    // Botones de cada estado (los mismos cambios que permite la API)
    const ACCIONES = {
        en_preparacion: [{ estado: 'despachado', texto: 'Marcar como despachado', clase: 'btn-primary' },
            { estado: 'cancelado', texto: 'Cancelar', clase: 'btn-outline-danger' }],
        pendiente: [{ estado: 'cancelado', texto: 'Cancelar', clase: 'btn-outline-danger' }],
        rechazado: [{ estado: 'cancelado', texto: 'Cancelar', clase: 'btn-outline-danger' }],
    };
    // Orden de los filtros: primero lo que hay que atender
    const FILTROS = ['en_preparacion', 'pendiente', 'despachado', 'entregado', 'rechazado', 'cancelado'];
    const pedidos = { lista: [], filtro: 'en_preparacion', cambio: null };

    const renderFiltros = () => {
        const conteo = pedidos.lista.reduce((acc, o) => ({ ...acc, [o.estado]: (acc[o.estado] || 0) + 1 }), {});
        const opciones = [...FILTROS.map((e) => [e, ESTADOS_ORDEN[e], conteo[e] || 0]), ['todos', 'Todos', pedidos.lista.length]];
        $('#pedidos-filtros').innerHTML = opciones.map(([clave, nombre, cantidad]) => {
            const activo = pedidos.filtro === clave;
            return `<button class="btn btn-sm chip ${activo ? 'btn-primary' : 'btn-outline-secondary'}" type="button" data-filtro="${clave}" role="tab" aria-selected="${activo}">
                ${escapar(nombre)} <span class="badge rounded-pill ms-1">${cantidad}</span></button>`;
        }).join('');

        const paraPreparar = conteo.en_preparacion || 0;
        $('#pedidos-para-preparar').textContent = paraPreparar;
        $('#pedidos-para-preparar').classList.toggle('d-none', !paraPreparar);
    };

    const renderPedidos = () => {
        renderFiltros();
        const lista = pedidos.filtro === 'todos' ? pedidos.lista : pedidos.lista.filter((o) => o.estado === pedidos.filtro);
        $('#pedidos-contador').textContent = `${pedidos.lista.length} pedido${pedidos.lista.length === 1 ? '' : 's'} en total`;
        $('#pedidos-lista').innerHTML = lista.length ? lista.map((o) => `
            <article class="tarjeta p-3">
                <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                    <div>
                        <div><span class="fw-semibold">Pedido #${o.id}</span>
                            <span class="text-body-secondary small ms-2">${formatoFechaHora.format(new Date(o.created_at))}</span></div>
                        <div class="small">${escapar(o.usuario_nombre)} · <a href="mailto:${escapar(o.usuario_email)}">${escapar(o.usuario_email)}</a></div>
                    </div>
                    ${badgeEstado(o.estado)}
                </div>
                <ul class="list-unstyled small mb-2">
                    ${o.items.map((i) => `
                        <li class="d-flex justify-content-between gap-3">
                            <span>${Number(i.cantidad)} × ${escapar(i.nombre)}</span>
                            <span class="text-body-secondary">${formatoPrecio.format(Number(i.precio_unitario) * Number(i.cantidad))}</span>
                        </li>`).join('')}
                </ul>
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div class="d-flex flex-wrap gap-2">
                        ${(ACCIONES[o.estado] || []).map((a) =>
                            `<button class="btn btn-sm ${a.clase}" type="button" data-pedido="${o.id}" data-estado="${a.estado}">${a.texto}</button>`).join('')}
                        ${o.mp_payment_id ? `<span class="small text-body-secondary align-self-center">Pago MP #${escapar(o.mp_payment_id)}</span>` : ''}
                    </div>
                    <div class="fw-bold ms-auto">Total ${formatoPrecio.format(Number(o.total))}</div>
                </div>
            </article>`).join('')
            : '<div class="tarjeta text-center text-body-secondary py-5">No hay pedidos en este estado</div>';
    };

    const cargarPedidos = async () => {
        $('#pedidos-error').classList.add('d-none');
        try {
            pedidos.lista = await api('/ordenes');
            renderPedidos();
        } catch (error) {
            manejarError(error, $('#pedidos-error'));
        }
    };

    const abrirCambioEstado = (pedido, estado) => {
        pedidos.cambio = { pedido, estado };
        const despachar = estado === 'despachado';
        $('#estado-titulo').textContent = despachar ? `Despachar el pedido #${pedido.id}` : `Cancelar el pedido #${pedido.id}`;
        $('#estado-texto').textContent = despachar
            ? `El pedido de ${pedido.usuario_nombre} pasa a "Despachado". No se puede deshacer.`
            : `El pedido de ${pedido.usuario_nombre} pasa a "Cancelado". No se puede deshacer.`;
        const pagado = pedido.estado === 'en_preparacion' && !despachar;
        $('#estado-advertencia').textContent = pagado
            ? 'Este pedido ya está pagado: los productos vuelven al stock, pero el dinero hay que devolverlo desde Mercado Pago.'
            : '';
        $('#estado-advertencia').classList.toggle('d-none', !pagado);
        $('#estado-error').classList.add('d-none');
        const boton = $('#btn-confirmar-estado');
        boton.textContent = despachar ? 'Marcar como despachado' : 'Cancelar pedido';
        boton.className = `btn ${despachar ? 'btn-primary' : 'btn-danger'}`;
        modalEstado.show();
    };

    $('#btn-confirmar-estado').addEventListener('click', async (e) => {
        const boton = e.currentTarget;
        const { pedido, estado } = pedidos.cambio;
        procesando($('#modalEstado'), boton, true, estado === 'despachado' ? 'Despachando...' : 'Cancelando...');
        try {
            await api(`/ordenes/${pedido.id}/estado`, { metodo: 'PATCH', body: { estado } });
            procesando($('#modalEstado'), boton, false);
            modalEstado.hide();
            avisar(estado === 'despachado' ? `Pedido #${pedido.id} despachado` : `Pedido #${pedido.id} cancelado`);
            // Cancelar un pedido pagado devuelve stock: se refrescan también los productos
            await Promise.all([cargarPedidos(), pedido.estado === 'en_preparacion' ? cargarProductos() : null]);
        } catch (error) {
            manejarError(error, $('#estado-error'));
            if (error.status === 409) cargarPedidos(); // el pedido cambió mientras tanto (ej. se pagó)
        } finally {
            procesando($('#modalEstado'), boton, false);
        }
    });

    $('#pedidos-filtros').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-filtro]');
        if (chip) { pedidos.filtro = chip.dataset.filtro; renderPedidos(); }
    });
    $('#pedidos-lista').addEventListener('click', (e) => {
        const boton = e.target.closest('[data-pedido]');
        if (!boton) return;
        const pedido = pedidos.lista.find((o) => o.id === Number(boton.dataset.pedido));
        if (pedido) abrirCambioEstado(pedido, boton.dataset.estado);
    });
    $('#btn-actualizar-pedidos').addEventListener('click', async (e) => {
        cargando(e.currentTarget, true, 'Actualizando...');
        await cargarPedidos();
        cargando(e.currentTarget, false);
    });
    // Al abrir la pestaña se traen los pedidos nuevos
    $('#tab-pedidos').addEventListener('shown.bs.tab', cargarPedidos);

    // ---------- Inicio ----------
    document.querySelectorAll('[data-nombre-tienda]').forEach((el) => { el.textContent = CONFIG.nombre; });
    document.title = `Panel de administración · ${CONFIG.nombre}`;

    try {
        const usuario = await exigir('admin'); // sin sesión vuelve a la tienda; un cliente va a su perfil
        if (!usuario) return;
        $('#admin-nombre').textContent = usuario.nombre;

        const [categorias] = await Promise.all([api('/productos/categorias', { auth: false }), cargarProductos(), cargarPedidos()]);
        estado.categorias = categorias;

        $('#cargando').classList.add('d-none');
        $('#contenido').classList.remove('d-none');
    } catch (error) {
        $('#cargando').classList.add('d-none');
        $('#error').textContent = error.message;
        $('#error').classList.remove('d-none');
    }
})();
