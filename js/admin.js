// Panel del administrador: lista de productos con alta, edición y baja
(async () => {
    const CONFIG = window.TIENDA_CONFIG;
    const { $, escapar, api, exigir, logout, cargando } = window.Sesion;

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
    ['#modalProducto', '#modalEliminar'].forEach((sel) =>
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

    const renderTabla = () => {
        const termino = estado.busqueda.trim().toLowerCase();
        const lista = estado.productos.filter((p) => !termino ||
            p.nombre.toLowerCase().includes(termino) || nombreCategoria(p.categoria).toLowerCase().includes(termino));

        $('#contador').textContent = `${estado.productos.length} producto${estado.productos.length === 1 ? '' : 's'} en el catálogo`;
        $('#tabla').innerHTML = lista.length ? lista.map((p) => `
            <tr>
                <td class="ps-3">
                    <div class="d-flex align-items-center gap-3">
                        ${miniatura(p)}
                        <div>
                            <div class="fw-semibold">${escapar(p.nombre)}</div>
                            <div class="text-body-secondary small">#${p.id}</div>
                        </div>
                    </div>
                </td>
                <td>${escapar(nombreCategoria(p.categoria))}</td>
                <td class="text-end text-nowrap">${formatoPrecio.format(p.precio)}</td>
                <td class="text-end">${stockBadge(p.stock)}</td>
                <td class="text-end pe-3 text-nowrap">
                    <button class="btn btn-sm btn-outline-secondary" type="button" data-editar="${p.id}">Editar</button>
                    <button class="btn btn-sm btn-outline-danger" type="button" data-eliminar="${p.id}">Eliminar</button>
                </td>
            </tr>`).join('')
            : `<tr><td colspan="5" class="text-center text-body-secondary py-5">${estado.productos.length ? 'No hay productos que coincidan con la búsqueda' : 'Todavía no hay productos. Creá el primero.'}</td></tr>`;
    };

    const cargarProductos = async () => {
        const productos = await api('/productos', { auth: false });
        estado.productos = productos.map((p) => ({ ...p, precio: Number(p.precio), stock: Number(p.stock) }));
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
    const abrirEliminar = (producto) => {
        estado.eliminando = producto;
        $('#eliminar-nombre').textContent = producto.nombre;
        $('#eliminar-error').classList.add('d-none');
        modalEliminar.show();
    };

    $('#btn-confirmar-eliminar').addEventListener('click', async (e) => {
        const boton = e.currentTarget;
        procesando($('#modalEliminar'), boton, true, 'Eliminando...');
        try {
            await api(`/productos/${estado.eliminando.id}`, { metodo: 'DELETE' });
            procesando($('#modalEliminar'), boton, false);
            modalEliminar.hide();
            avisar('Producto eliminado');
            await cargarProductos();
        } catch (error) {
            // 409: tiene ventas registradas (la API sugiere dejarlo con stock 0)
            manejarError(error, $('#eliminar-error'));
        } finally {
            procesando($('#modalEliminar'), boton, false);
        }
    });

    // ---------- Eventos generales ----------
    $('#tabla').addEventListener('click', (e) => {
        const editar = e.target.closest('[data-editar]');
        const eliminar = e.target.closest('[data-eliminar]');
        const buscar = (id) => estado.productos.find((p) => p.id === Number(id));
        if (editar) abrirFormulario(buscar(editar.dataset.editar));
        if (eliminar) abrirEliminar(buscar(eliminar.dataset.eliminar));
    });
    $('#buscador').addEventListener('input', (e) => { estado.busqueda = e.target.value; renderTabla(); });
    $('#btn-nuevo').addEventListener('click', () => abrirFormulario());
    $('#btn-logout').addEventListener('click', (e) => { e.currentTarget.disabled = true; logout(); });

    // ---------- Inicio ----------
    document.querySelectorAll('[data-nombre-tienda]').forEach((el) => { el.textContent = CONFIG.nombre; });
    document.title = `Panel de administración · ${CONFIG.nombre}`;

    try {
        const usuario = await exigir('admin'); // sin sesión vuelve a la tienda; un cliente va a su perfil
        if (!usuario) return;
        $('#admin-nombre').textContent = usuario.nombre;

        const [categorias] = await Promise.all([api('/productos/categorias', { auth: false }), cargarProductos()]);
        estado.categorias = categorias;

        $('#cargando').classList.add('d-none');
        $('#contenido').classList.remove('d-none');
    } catch (error) {
        $('#cargando').classList.add('d-none');
        $('#error').textContent = error.message;
        $('#error').classList.remove('d-none');
    }
})();
