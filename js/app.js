(() => {
    const CONFIG = window.TIENDA_CONFIG;
    const { contacto } = CONFIG;

    // ---------- Íconos SVG ----------
    const svg = (contenido, extra = '') =>
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ${extra}>${contenido}</svg>`;

    const CATEGORIAS = {
        auriculares: { nombre: 'Auriculares', icono: svg('<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M3 14h3v6H4a1 1 0 0 1-1-1z"/><path d="M21 14h-3v6h2a1 1 0 0 0 1-1z"/>') },
        microfonos: { nombre: 'Micrófonos', icono: svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4M8 22h8"/>') },
        parlantes: { nombre: 'Parlantes', icono: svg('<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="6.5" r="1"/>') },
        monitores: { nombre: 'Monitores', icono: svg('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>') },
        'placas-madre': { nombre: 'Placas madre', icono: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="6" height="6"/><path d="M16 7h2M16 10h2M16 13h2M7 17h10"/>') },
        mouses: { nombre: 'Mouses', icono: svg('<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>') },
        teclados: { nombre: 'Teclados', icono: svg('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>') },
    };

    const ICONOS = {
        whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.2-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.47 9.48-9.47a9.4 9.4 0 0 1 6.7 2.78 9.4 9.4 0 0 1 2.77 6.7c0 5.22-4.25 9.46-9.47 9.46zm8.06-17.53A11.33 11.33 0 0 0 12.04.63C5.76.63.65 5.74.65 12.02c0 2 .52 3.96 1.52 5.69L.55 23.6l6.04-1.58a11.37 11.37 0 0 0 5.44 1.39h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.33-8.05z"/></svg>',
        email: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>', 'stroke-width="2"'),
        instagram: svg('<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>', 'stroke-width="2"'),
        facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.69V4.14A22.6 22.6 0 0 0 14.32 4c-2.44 0-4.12 1.49-4.12 4.23v2.37H7.44v3.2h2.76V22z"/></svg>',
    };

    // ---------- Utilidades ----------
    const $ = (sel) => document.querySelector(sel);
    const formatoPrecio = new Intl.NumberFormat(CONFIG.moneda.locale, { style: 'currency', currency: CONFIG.moneda.codigo });
    const escapar = (texto) => String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const normalizar = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const categoria = (clave) => CATEGORIAS[clave] || { nombre: clave, icono: '' };

    // Foto del producto; si no tiene (o el archivo no existe) se muestra el ícono de la categoría
    const imagen = (p, cat) => p.imagen
        ? `<div class="producto__imagen con-foto" data-categoria="${escapar(p.categoria)}">
               <img class="producto__foto" src="${escapar(p.imagen)}" alt="${escapar(p.nombre)}" loading="lazy">
           </div>`
        : `<div class="producto__imagen">${cat.icono}</div>`;

    const estadoStock = (stock) => {
        if (stock <= 0) return { clase: 'sin', texto: 'Sin stock' };
        if (stock <= 3) return { clase: 'poco', texto: 'Últimas unidades' };
        return { clase: 'ok', texto: 'Disponible' };
    };

    // Divide un array en grupos de "n" (para armar los slides del carrusel)
    const enGrupos = (lista, n) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, i * n + n));

    // ---------- Enlaces de contacto ----------
    const mensajeConsulta = (producto) => producto
        ? `Hola! Quería consultar por el producto "${producto.nombre}" (código #${producto.id}) que vi en el catálogo.`
        : 'Hola! Quería hacer una consulta sobre sus productos.';

    const enlaces = {
        whatsapp: (p) => `https://wa.me/${contacto.whatsapp || ''}?text=${encodeURIComponent(mensajeConsulta(p))}`,
        email: (p) => `mailto:${contacto.email}?subject=${encodeURIComponent(p ? `Consulta: ${p.nombre}` : 'Consulta')}&body=${encodeURIComponent(mensajeConsulta(p))}`,
        instagram: () => `https://instagram.com/${contacto.instagram}`,
        facebook: () => `https://facebook.com/${contacto.facebook}`,
    };

    const boton = (tipo, texto, producto) => {
        const externo = tipo !== 'email' ? 'target="_blank" rel="noopener"' : '';
        return `<a class="btn btn-lg btn-contacto btn--${tipo}" href="${escapar(enlaces[tipo](producto))}" ${externo}>${ICONOS[tipo]}${texto}</a>`;
    };

    // ---------- Estado ----------
    const estado = { productos: [], categoria: 'todas', busqueda: '', orden: 'nombre' };

    // ---------- Tarjeta de producto (se usa en el carrusel y en la grilla) ----------
    const tarjeta = (p) => {
        const cat = categoria(p.categoria);
        const st = estadoStock(p.stock);
        return `
            <article class="producto d-flex flex-column" tabindex="0" data-id="${p.id}" aria-label="Ver ${escapar(p.nombre)}">
                ${imagen(p, cat)}
                <div class="p-3 d-flex flex-column gap-1 flex-grow-1">
                    <span class="producto__categoria">${cat.nombre}</span>
                    <h3 class="h6 fw-semibold mb-0">${escapar(p.nombre)}</h3>
                    <div class="mt-auto pt-2 d-flex justify-content-between align-items-center">
                        <span class="producto__precio">${formatoPrecio.format(p.precio)}</span>
                        <span class="badge rounded-pill stock stock--${st.clase}">${st.texto}</span>
                    </div>
                </div>
            </article>`;
    };

    // ---------- Carrusel principal ----------
    const renderHero = () => {
        $('#hero-indicadores').innerHTML = CONFIG.slides.map((_, i) =>
            `<button type="button" data-bs-target="#carruselHero" data-bs-slide-to="${i}" ${i === 0 ? 'class="active" aria-current="true"' : ''} aria-label="Slide ${i + 1}"></button>`).join('');

        $('#hero-slides').innerHTML = CONFIG.slides.map((s, i) => `
            <div class="carousel-item ${i === 0 ? 'active' : ''}">
                <div class="hero-slide ${s.imagen ? 'con-imagen' : ''}"
                     style="--fondo: ${escapar(s.fondo)}${s.imagen ? `; --imagen: url('${escapar(s.imagen)}')` : ''}${s.posicion ? `; --pos: ${escapar(s.posicion)}` : ''}">
                    <div class="container">
                        <div class="row align-items-center">
                            <div class="col-md-7 px-md-5">
                                <h1 class="mb-3">${escapar(s.titulo)}</h1>
                                <p class="mb-4">${escapar(s.texto)}</p>
                                <a href="${s.enlace.startsWith('categoria:') ? '#catalogo' : escapar(s.enlace)}"
                                   class="btn btn-primary btn-lg rounded-pill px-4"
                                   ${s.enlace.startsWith('categoria:') ? `data-filtrar="${escapar(s.enlace.split(':')[1])}"` : ''}>${escapar(s.boton)}</a>
                            </div>
                            ${s.imagen ? '' : `<div class="col-md-5 d-none d-md-flex justify-content-center hero-icono">${categoria(s.icono).icono}</div>`}
                        </div>
                    </div>
                </div>
            </div>`).join('');
    };

    // ---------- Carrusel de destacados ----------
    // Los productos que el admin marcó como destacados. Cantidad por slide según el ancho de pantalla.
    const porSlide = () => (window.innerWidth >= 992 ? 4 : window.innerWidth >= 576 ? 2 : 1);
    let ultimoPorSlide = 0;

    const renderDestacados = () => {
        const n = porSlide();
        if (n === ultimoPorSlide || !estado.productos.length) return;
        ultimoPorSlide = n;

        const destacados = estado.productos.filter((p) => p.destacado);
        // Sin destacados no se muestra la sección (ni su link del menú)
        $('#destacados').classList.toggle('d-none', !destacados.length);
        document.querySelector('a[href="#destacados"]')?.parentElement.classList.toggle('d-none', !destacados.length);
        if (!destacados.length) return;
        // Las flechas solo si hay más de un slide
        $('#destacados-flechas').classList.toggle('invisible', destacados.length <= n);

        const columna = `col-${12 / n}`;
        $('#destacados-slides').innerHTML = enGrupos(destacados, n).map((grupo, i) => `
            <div class="carousel-item ${i === 0 ? 'active' : ''}">
                <div class="row g-4">${grupo.map((p) => `<div class="${columna}">${tarjeta(p)}</div>`).join('')}</div>
            </div>`).join('');
    };

    // ---------- Catálogo ----------
    const renderChips = () => {
        const conteo = estado.productos.reduce((acc, p) => ({ ...acc, [p.categoria]: (acc[p.categoria] || 0) + 1 }), {});
        const opciones = [['todas', 'Todas', estado.productos.length],
            ...Object.entries(CATEGORIAS).filter(([k]) => conteo[k]).map(([k, c]) => [k, c.nombre, conteo[k]])];

        $('#chips').innerHTML = opciones.map(([clave, nombre, cantidad]) => {
            const activo = estado.categoria === clave;
            return `<button class="btn btn-sm chip ${activo ? 'btn-primary' : 'btn-outline-secondary'}" data-categoria="${clave}" role="tab" aria-selected="${activo}">
                ${nombre} <span class="badge rounded-pill ms-1">${cantidad}</span>
            </button>`;
        }).join('');
    };

    const productosFiltrados = () => {
        const termino = normalizar(estado.busqueda.trim());
        const comparadores = {
            nombre: (a, b) => a.nombre.localeCompare(b.nombre),
            'precio-asc': (a, b) => a.precio - b.precio,
            'precio-desc': (a, b) => b.precio - a.precio,
        };
        return estado.productos
            .filter((p) => (estado.categoria === 'todas' || p.categoria === estado.categoria) &&
                (!termino || normalizar(p.nombre).includes(termino)))
            .sort(comparadores[estado.orden]);
    };

    const renderGrilla = () => {
        const lista = productosFiltrados();
        $('#contador').textContent = `${lista.length} producto${lista.length === 1 ? '' : 's'}`;
        $('#grilla').innerHTML = lista.length
            ? lista.map((p) => `<div class="col-12 col-sm-6 col-lg-4 col-xl-3">${tarjeta(p)}</div>`).join('')
            : '<div class="col-12 text-center py-5 text-body-secondary"><p class="h5 text-body">No encontramos productos</p>Probá con otra búsqueda o categoría.</div>';
    };

    const filtrarPorCategoria = (clave) => {
        estado.categoria = clave;
        renderChips();
        renderGrilla();
    };

    // ---------- Modal de detalle ----------
    const modal = new bootstrap.Modal('#modalProducto');

    const abrirModal = (id) => {
        const p = estado.productos.find((x) => x.id === id);
        if (!p) return;
        const cat = categoria(p.categoria);
        const st = estadoStock(p.stock);

        $('#modal-contenido').innerHTML = `
            ${imagen(p, cat)}
            <div class="p-4 d-flex flex-column gap-2">
                <span class="producto__categoria">${cat.nombre} · Código #${p.id}</span>
                <h3 class="fw-bold mb-0">${escapar(p.nombre)}</h3>
                <div><span class="badge rounded-pill stock stock--${st.clase}">${st.texto}</span></div>
                <span class="fs-2 fw-bold">${formatoPrecio.format(p.precio)}</span>
                ${Sesion.esAdmin() ? '' : comprar(p)}
                <p class="text-body-secondary small mb-1 mt-2">¿Tenés dudas? Escribinos y te asesoramos.</p>
                <div class="row g-2">
                    <div class="col-sm-6 d-grid">${boton('whatsapp', 'WhatsApp', p)}</div>
                    <div class="col-sm-6 d-grid">${boton('email', 'Email', p)}</div>
                </div>
            </div>`;
        modal.show();
    };

    // Cantidad + "Agregar al carrito" (el admin no compra, no lo ve)
    const comprar = (p) => {
        if (p.stock <= 0) {
            return '<button class="btn btn-secondary btn-lg w-100" type="button" disabled>Sin stock</button>';
        }
        const maximo = Math.min(p.stock, 99);
        return `
            <div class="d-flex gap-2 align-items-stretch" data-comprar="${p.id}">
                <div class="cantidad" role="group" aria-label="Cantidad">
                    <button type="button" data-paso="-1" aria-label="Una unidad menos" disabled>−</button>
                    <input type="number" value="1" min="1" max="${maximo}" inputmode="numeric" aria-label="Cantidad" data-cantidad>
                    <button type="button" data-paso="1" aria-label="Una unidad más" ${maximo <= 1 ? 'disabled' : ''}>+</button>
                </div>
                <button class="btn btn-primary btn-lg flex-grow-1" type="button" data-agregar data-requiere-login>Agregar al carrito</button>
            </div>
            <div class="alert alert-danger py-2 small mt-2 mb-0 d-none" data-error-carrito></div>`;
    };

    // Selector de cantidad y "Agregar al carrito" dentro del modal
    const ajustarCantidad = (zona, valor) => {
        const input = zona.querySelector('[data-cantidad]');
        const maximo = Number(input.max);
        const cantidad = Math.min(Math.max(1, Math.trunc(Number(valor)) || 1), maximo);
        input.value = cantidad;
        zona.querySelector('[data-paso="-1"]').disabled = cantidad <= 1;
        zona.querySelector('[data-paso="1"]').disabled = cantidad >= maximo;
        return cantidad;
    };

    $('#modal-contenido').addEventListener('click', async (e) => {
        const zona = e.target.closest('[data-comprar]');
        if (!zona) return;
        const input = zona.querySelector('[data-cantidad]');
        const paso = e.target.closest('[data-paso]');
        if (paso) { ajustarCantidad(zona, Number(input.value) + Number(paso.dataset.paso)); return; }

        const agregar = e.target.closest('[data-agregar]');
        if (!agregar) return;
        const error = $('#modal-contenido [data-error-carrito]');
        error.classList.add('d-none');
        const cantidad = ajustarCantidad(zona, input.value);
        if (!Sesion.usuario()) modal.hide(); // se abre el login: el modal no debe taparlo
        try {
            const agregado = await Carrito.agregar(Number(zona.dataset.comprar), cantidad, agregar);
            if (agregado) { modal.hide(); Carrito.abrir(); }
        } catch (err) {
            error.textContent = err.message; // ej. stock insuficiente contando lo que ya hay en el carrito
            error.classList.remove('d-none');
        }
    });
    $('#modal-contenido').addEventListener('change', (e) => {
        const zona = e.target.closest('[data-comprar]');
        if (zona && e.target.matches('[data-cantidad]')) ajustarCantidad(zona, e.target.value);
    });

    // ---------- Secciones fijas ----------
    const renderEstatico = () => {
        document.title = `${CONFIG.nombre} · Catálogo`;
        document.querySelectorAll('[data-nombre-tienda]').forEach((el) => { el.textContent = CONFIG.nombre; });
        $('#anio').textContent = new Date().getFullYear();
        $('#horario').textContent = `🕒 ${contacto.horario}`;
        $('#ubicacion').textContent = `📍 ${contacto.ubicacion}`;

        $('#servicios-lista').innerHTML = CONFIG.servicios.map((s) =>
            `<div class="col-sm-6 col-lg-3"><div class="servicio"><h3 class="h6 fw-bold">${escapar(s.titulo)}</h3><p class="text-body-secondary small mb-0">${escapar(s.texto)}</p></div></div>`).join('');

        $('#contacto-botones').innerHTML = [
            boton('whatsapp', 'Escribinos por WhatsApp'),
            boton('email', escapar(contacto.email)),
            contacto.instagram && boton('instagram', `@${escapar(contacto.instagram)}`),
            contacto.facebook && boton('facebook', 'Facebook'),
        ].filter(Boolean).join('');

        document.body.insertAdjacentHTML('beforeend',
            `<a class="wa-flotante" href="${escapar(enlaces.whatsapp())}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICONOS.whatsapp}</a>`);
    };

    // ---------- Carga de datos ----------
    const cargarProductos = async () => {
        const skeletons = (n, col) => Array.from({ length: n }, () => `<div class="${col}"><div class="skeleton"></div></div>`).join('');
        $('#grilla').innerHTML = skeletons(8, 'col-12 col-sm-6 col-lg-4 col-xl-3');
        $('#destacados-placeholder')?.insertAdjacentHTML('beforeend', skeletons(porSlide(), `col-${12 / porSlide()}`));

        try {
            const respuesta = await fetch(`${CONFIG.apiUrl}/productos`);
            const json = await respuesta.json();
            if (!respuesta.ok || json.status !== 'success') throw new Error(json.message || 'Error al cargar');

            // MySQL devuelve DECIMAL como string: lo convertimos a número
            estado.productos = json.data.map((p) => ({ ...p, precio: Number(p.precio), stock: Number(p.stock), destacado: Boolean(p.destacado) }));
            ultimoPorSlide = 0;
            renderDestacados();
            renderChips();
            renderGrilla();
        } catch (error) {
            console.error(error);
            $('#contador').textContent = '';
            $('#destacados').classList.add('d-none');
            $('#grilla').innerHTML = `<div class="col-12 text-center py-5 text-body-secondary">
                <p class="h5 text-body">No pudimos cargar el catálogo</p>Intentá de nuevo en unos minutos.<br><br>
                <button class="btn btn-outline-secondary" id="reintentar">Reintentar</button></div>`;
            $('#reintentar').addEventListener('click', () => { $('#destacados').classList.remove('d-none'); cargarProductos(); });
        }
    };

    // ---------- Eventos ----------
    $('#chips').addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (chip) filtrarPorCategoria(chip.dataset.categoria);
    });
    $('#buscador').addEventListener('input', (e) => { estado.busqueda = e.target.value; renderGrilla(); });
    $('#orden').addEventListener('change', (e) => { estado.orden = e.target.value; renderGrilla(); });

    // Botones del hero que filtran una categoría
    $('#hero-slides').addEventListener('click', (e) => {
        const enlace = e.target.closest('[data-filtrar]');
        if (enlace) filtrarPorCategoria(enlace.dataset.filtrar);
    });

    // Click / Enter sobre cualquier tarjeta (carrusel o grilla) abre el detalle
    document.addEventListener('click', (e) => {
        const card = e.target.closest('.producto[data-id]');
        if (card && !card.closest('.modal')) abrirModal(Number(card.dataset.id));
    });
    document.addEventListener('keydown', (e) => {
        const card = e.target.closest?.('.producto[data-id]');
        if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrirModal(Number(card.dataset.id)); }
    });

    // Cerrar el menú hamburguesa al elegir una opción (en móvil)
    document.querySelectorAll('#menu .nav-link').forEach((link) =>
        link.addEventListener('click', () => bootstrap.Collapse.getInstance('#menu')?.hide()));

    window.addEventListener('resize', renderDestacados);

    // Si una foto no carga (no existe el archivo, link roto), se reemplaza por el ícono.
    // Se escucha en fase de captura porque el evento "error" de <img> no burbujea.
    document.addEventListener('error', (e) => {
        if (!e.target.matches?.('img.producto__foto')) return;
        const contenedor = e.target.parentElement;
        contenedor.classList.remove('con-foto');
        contenedor.innerHTML = categoria(contenedor.dataset.categoria).icono;
    }, true);

    renderHero();
    renderEstatico();
    Sesion.renderMenu();
    Sesion.validarEnSegundoPlano();
    Carrito.init({ iconoCategoria: (clave) => categoria(clave).icono });
    cargarProductos();
})();
