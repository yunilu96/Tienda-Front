// =====================================================================
//  SESIÓN DEL USUARIO (compartido por index.html, perfil.html y admin.html)
//  - Guarda el token y los datos del usuario en localStorage.
//  - api(): llama a la API con el token. Si la API responde 401 (sesión vencida,
//    cerrada o iniciada en otro dispositivo) se borra la sesión.
//  - Dibuja en el menú el botón "Iniciar sesión" con sus paneles de login y
//    registro, o el ícono de usuario si ya hay sesión.
// =====================================================================
window.Sesion = (() => {
    const CONFIG = window.TIENDA_CONFIG;
    const CLAVE = 'tienda_sesion';

    // ---------- Utilidades ----------
    const $ = (sel, raiz = document) => raiz.querySelector(sel);
    const escapar = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // ---------- Almacenamiento ----------
    const obtener = () => {
        try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; }
    };
    const guardar = (datos) => localStorage.setItem(CLAVE, JSON.stringify(datos));
    const borrar = () => localStorage.removeItem(CLAVE);
    const usuario = () => obtener()?.usuario || null;
    const esAdmin = () => usuario()?.rol === 'admin';

    // ---------- Llamadas a la API ----------
    class ErrorApi extends Error {
        constructor(mensaje, status, errores = []) {
            super(mensaje);
            this.status = status;
            this.errores = errores;
        }
    }

    // opciones.body puede ser un objeto (se manda como JSON) o un FormData (formulario con archivo)
    const api = async (ruta, { metodo = 'GET', body, auth = true } = {}) => {
        const headers = {};
        const token = obtener()?.token;
        if (auth && token) headers.Authorization = `Bearer ${token}`;
        if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';

        let respuesta;
        try {
            respuesta = await fetch(CONFIG.apiUrl + ruta, {
                method: metodo,
                headers,
                body: body instanceof FormData ? body : body && JSON.stringify(body),
            });
        } catch {
            throw new ErrorApi('No pudimos conectarnos con el servidor. Intentá de nuevo en unos minutos.', 0);
        }

        const json = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok || json.status !== 'success') {
            // Token rechazado: la sesión ya no sirve
            if (respuesta.status === 401 && auth && token) borrar();
            const errores = json.errors || [];
            const mensaje = errores.length
                ? errores.map((e) => e.mensaje).join('. ')
                : json.message || 'Ocurrió un error inesperado';
            throw new ErrorApi(mensaje, respuesta.status, errores);
        }
        return json.data;
    };

    // ---------- Acciones de sesión ----------
    const CLAVE_SIN_AUTO = 'tienda_sin_auto_google'; // se cerró sesión a mano: One Tap pregunta en vez de entrar solo
    const iniciar = (datos) => {
        guardar({ token: datos.token, usuario: datos.usuario });
        localStorage.removeItem(CLAVE_SIN_AUTO);
        return datos.usuario;
    };

    const login = async (email, password) =>
        iniciar(await api('/auth/login', { metodo: 'POST', body: { email, password }, auth: false }));

    const registro = async (nombre, email, password) =>
        iniciar(await api('/auth/registro', { metodo: 'POST', body: { nombre, email, password }, auth: false }));

    const loginGoogle = async (credential) =>
        iniciar(await api('/auth/google', { metodo: 'POST', body: { credential }, auth: false }));

    // Cierra la sesión en el servidor (el token deja de servir) y en el navegador
    const logout = async () => {
        try { await api('/auth/logout', { metodo: 'POST' }); } catch { /* si falla, igual se cierra acá */ }
        borrar();
        // Sin esto, One Tap volvería a iniciar sesión solo apenas se recarga la página
        localStorage.setItem(CLAVE_SIN_AUTO, '1');
        location.href = 'index.html';
    };

    // A dónde va cada usuario después de iniciar sesión:
    // el admin a su panel; el cliente se queda donde estaba (o vuelve a la página protegida
    // que lo mandó a iniciar sesión, ej. perfil.html)
    const CLAVE_VOLVER = 'tienda_volver';
    const destino = (u) => {
        if (u.rol === 'admin') return 'admin.html';
        const volver = sessionStorage.getItem(CLAVE_VOLVER);
        sessionStorage.removeItem(CLAVE_VOLVER);
        return volver || null; // null = recargar la página actual
    };
    const irA = (u) => {
        const pagina = destino(u);
        if (pagina) location.href = pagina;
        else location.reload();
    };
    // Página de un rol distinto: el admin va a su panel y el cliente a su perfil
    const paginaDelRol = (u) => (u.rol === 'admin' ? 'admin.html' : 'perfil.html');
    const pedirLogin = () => {
        sessionStorage.setItem(CLAVE_VOLVER, (location.pathname.split('/').pop() || 'index.html') + location.search);
        location.replace('index.html#ingresar');
    };

    // ---------- Spinner en botones ----------
    // cargando(boton, true, 'Guardando...') deshabilita el botón y muestra un spinner de Bootstrap;
    // cargando(boton, false) lo deja como estaba
    const cargando = (boton, activo, texto) => {
        if (activo) {
            boton.dataset.textoOriginal ??= boton.innerHTML;
            boton.disabled = true;
            boton.innerHTML = `<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span><span role="status">${escapar(texto || boton.textContent.trim())}</span>`;
        } else {
            boton.disabled = false;
            if (boton.dataset.textoOriginal !== undefined) boton.innerHTML = boton.dataset.textoOriginal;
            delete boton.dataset.textoOriginal;
        }
    };

    // Para perfil.html y admin.html: exige sesión (y rol) y la valida con el servidor.
    // Devuelve el usuario actualizado o redirige.
    const exigir = async (rol) => {
        if (!obtener()) { pedirLogin(); return null; }
        try {
            const u = await api('/auth/perfil');
            guardar({ ...obtener(), usuario: u });
            if (rol && u.rol !== rol) { location.replace(paginaDelRol(u)); return null; }
            return u;
        } catch (error) {
            if (error.status === 401) { pedirLogin(); return null; }
            throw error;
        }
    };

    // ---------- Estados de las órdenes (los mismos de la API) ----------
    const ESTADOS_ORDEN = {
        pendiente: 'Pago pendiente',
        en_preparacion: 'En preparación',
        despachado: 'Despachado',
        entregado: 'Entregado',
        cancelado: 'Cancelado',
        rechazado: 'Pago rechazado',
    };
    const badgeEstado = (estado) =>
        `<span class="badge rounded-pill estado estado--${escapar(estado)}">${escapar(ESTADOS_ORDEN[estado] || estado)}</span>`;

    // ---------- Íconos ----------
    const ICONO_USUARIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
    const ICONO_PANEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>';
    const ICONO_GOOGLE = '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

    // ---------- Menú: botón de login o ícono de usuario ----------
    const htmlPaneles = () => `
        <div class="auth-pop" id="pop-login" role="dialog" aria-labelledby="pop-login-titulo" hidden>
            <h2 class="h6 fw-bold mb-3" id="pop-login-titulo">Iniciar sesión</h2>
            <div class="alert alert-info py-2 small d-none" data-aviso></div>
            <form id="form-login" novalidate>
                <div class="mb-2">
                    <label class="form-label small mb-1" for="login-email">Email</label>
                    <input class="form-control" type="email" id="login-email" name="email" autocomplete="email" required>
                </div>
                <div class="mb-3">
                    <label class="form-label small mb-1" for="login-password">Contraseña</label>
                    <input class="form-control" type="password" id="login-password" name="password" autocomplete="current-password" required>
                </div>
                <div class="alert alert-danger py-2 small d-none" data-error></div>
                <button class="btn btn-primary w-100" type="submit">Ingresar</button>
            </form>
            <div class="auth-pop__separador"><span>o</span></div>
            <div class="auth-google" data-google="signin_with"></div>
            <p class="small text-center mt-3 mb-0">¿No tenés cuenta? <a href="#" data-abrir="pop-registro">Creá una aquí.</a></p>
        </div>

        <div class="auth-pop" id="pop-registro" role="dialog" aria-labelledby="pop-registro-titulo" hidden>
            <h2 class="h6 fw-bold mb-3" id="pop-registro-titulo">Crear cuenta</h2>
            <form id="form-registro" novalidate>
                <div class="mb-2">
                    <label class="form-label small mb-1" for="registro-nombre">Nombre</label>
                    <input class="form-control" type="text" id="registro-nombre" name="nombre" autocomplete="name" minlength="2" maxlength="100" required>
                </div>
                <div class="mb-2">
                    <label class="form-label small mb-1" for="registro-email">Email</label>
                    <input class="form-control" type="email" id="registro-email" name="email" autocomplete="email" required>
                </div>
                <div class="mb-3">
                    <label class="form-label small mb-1" for="registro-password">Contraseña</label>
                    <input class="form-control" type="password" id="registro-password" name="password" autocomplete="new-password" minlength="8" maxlength="72" required>
                    <div class="form-text">Mínimo 8 caracteres.</div>
                </div>
                <div class="alert alert-danger py-2 small d-none" data-error></div>
                <button class="btn btn-primary w-100" type="submit">Crear cuenta</button>
            </form>
            <div class="auth-pop__separador"><span>o</span></div>
            <div class="auth-google" data-google="signup_with"></div>
            <p class="small text-center mt-3 mb-0">¿Ya tenés cuenta? <a href="#" data-abrir="pop-login">Iniciá sesión.</a></p>
        </div>`;

    const htmlUsuario = (u) => u.rol === 'admin'
        ? `<a class="btn btn-outline-secondary btn-sm rounded-pill d-inline-flex align-items-center gap-2 btn-icono" href="admin.html" title="Panel de administración">${ICONO_PANEL}<span>Panel</span></a>`
        : `<a class="btn-usuario" href="perfil.html" title="Mi perfil (${escapar(u.nombre)})" aria-label="Mi perfil">${ICONO_USUARIO}</a>`;

    // Muestra un panel y cierra el otro
    const abrirPanel = (id) => {
        document.querySelectorAll('.auth-pop').forEach((p) => { p.hidden = p.id !== id; });
        $('#btn-ingresar')?.setAttribute('aria-expanded', String(Boolean(id)));
        if (!id) return;
        const panel = $(`#${id}`);
        panel.querySelectorAll('[data-error]').forEach((e) => e.classList.add('d-none'));
        renderGoogle(panel);
        $('input', panel)?.focus();
    };

    const mostrarError = (form, mensaje) => {
        const caja = $('[data-error]', form.closest('.auth-pop'));
        caja.textContent = mensaje;
        caja.classList.remove('d-none');
    };

    // Ejecuta una acción de login con el botón deshabilitado y, si sale bien, lleva a su página
    const enviar = async (form, accion) => {
        const boton = $('button[type="submit"]', form);
        cargando(boton, true, 'Ingresando...');
        try {
            const u = await accion();
            irA(u); // el botón queda con el spinner hasta que cambia la página
        } catch (error) {
            mostrarError(form, error.message);
            cargando(boton, false);
        }
    };

    // ---------- Google ----------
    let googleListo = null;
    const cargarGoogle = () => {
        googleListo ??= new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.onload = () => {
                google.accounts.id.initialize({
                    client_id: CONFIG.googleClientId,
                    callback: async ({ credential }) => {
                        const panel = $('.auth-pop:not([hidden])');
                        if (panel) {
                            await enviar($('form', panel), () => loginGoogle(credential));
                            return;
                        }
                        // Vino de One Tap, con los paneles cerrados: si falla, se abre el login para mostrar el error
                        try {
                            irA(await loginGoogle(credential));
                        } catch (error) {
                            abrirPanel('pop-login');
                            mostrarError($('#form-login'), error.message);
                        }
                    },
                    // One Tap: si ya se entró antes con una sola cuenta de Google, inicia sesión sin tocar nada
                    auto_select: !localStorage.getItem(CLAVE_SIN_AUTO),
                    cancel_on_tap_outside: false,
                    itp_support: true, // que también aparezca en Safari
                });
                resolve();
            };
            script.onerror = () => { googleListo = null; reject(); };
            document.head.appendChild(script);
        });
        return googleListo;
    };

    const renderGoogle = async (panel) => {
        const contenedor = $('[data-google]', panel);
        if (!contenedor || contenedor.dataset.listo) return;
        const texto = contenedor.dataset.google;

        if (!CONFIG.googleClientId) {
            contenedor.innerHTML = `<button type="button" class="btn btn-light w-100 btn-google" disabled title="Falta configurar googleClientId en js/config.js">${ICONO_GOOGLE}${texto === 'signup_with' ? 'Registrarse con Google' : 'Iniciar sesión con Google'}</button>`;
            return;
        }
        try {
            await cargarGoogle();
            contenedor.innerHTML = '';
            google.accounts.id.renderButton(contenedor, {
                theme: 'filled_black', size: 'large', shape: 'pill', text: texto, width: contenedor.clientWidth || 280,
            });
            contenedor.dataset.listo = '1';
        } catch {
            contenedor.innerHTML = '<p class="small text-body-secondary text-center mb-0">No se pudo cargar el inicio de sesión con Google.</p>';
        }
    };

    // One Tap: el cartel de Google "Continuar como ..." que aparece solo, sin abrir el panel de login.
    // Se muestra una sola vez por carga de página
    let oneTapPedido = false;
    const mostrarOneTap = async () => {
        if (oneTapPedido || !CONFIG.googleClientId) return;
        oneTapPedido = true;
        try {
            await cargarGoogle();
            if (!usuario()) google.accounts.id.prompt();
        } catch { /* sin Google, queda el login normal */ }
    };

    // Abre el panel de login desde otra parte de la página (ej. "Agregar al carrito" sin sesión).
    // En el celular el panel está dentro del menú hamburguesa: se despliega el menú primero
    const abrirLogin = (mensaje) => {
        if (!$('#btn-ingresar')) return;
        if (window.innerWidth < 768) bootstrap.Collapse.getOrCreateInstance('#menu').show();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        abrirPanel('pop-login');
        const aviso = $('#pop-login [data-aviso]');
        aviso.textContent = mensaje || '';
        aviso.classList.toggle('d-none', !mensaje);
    };

    // Dibuja el botón o el ícono en el elemento #zona-usuario del menú
    const renderMenu = () => {
        const zona = $('#zona-usuario');
        if (!zona) return;
        const u = usuario();

        if (u) {
            zona.innerHTML = htmlUsuario(u);
            return;
        }

        zona.innerHTML = `
            <button class="btn btn-primary btn-sm rounded-pill px-3" type="button" id="btn-ingresar" aria-haspopup="dialog" aria-expanded="false">Iniciar sesión</button>
            ${htmlPaneles()}`;

        $('#btn-ingresar').addEventListener('click', (e) => {
            e.stopPropagation();
            $('#pop-login [data-aviso]').classList.add('d-none');
            const abierto = $('.auth-pop:not([hidden])');
            abrirPanel(abierto ? null : 'pop-login');
        });

        zona.addEventListener('click', (e) => {
            const enlace = e.target.closest('[data-abrir]');
            if (enlace) { e.preventDefault(); abrirPanel(enlace.dataset.abrir); }
        });

        $('#form-login').addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            if (!form.reportValidity()) return;
            enviar(form, () => login(form.email.value.trim(), form.password.value));
        });

        $('#form-registro').addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            if (!form.reportValidity()) return;
            // minlength solo lo controla el navegador mientras se escribe: se verifica igual (lo pide la API)
            if (form.password.value.length < 8) {
                mostrarError(form, 'La contraseña debe tener al menos 8 caracteres');
                return;
            }
            enviar(form, () => registro(form.nombre.value.trim(), form.email.value.trim(), form.password.value));
        });

        // Se cierra con Escape o con un click afuera
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirPanel(null); });
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.auth-pop, #btn-ingresar, [data-requiere-login]') && !e.target.closest('iframe')) abrirPanel(null);
        });

        // Desde perfil.html o admin.html sin sesión se llega con #ingresar: se abre el login
        if (location.hash === '#ingresar') {
            history.replaceState(null, '', location.pathname);
            abrirPanel('pop-login');
        }

        mostrarOneTap();
    };

    // En la tienda: si hay sesión guardada, se confirma con el servidor que siga activa.
    // Si se cerró (o se inició en otro dispositivo) vuelve a aparecer el botón de login.
    const validarEnSegundoPlano = async () => {
        if (!obtener()) return;
        try {
            const u = await api('/auth/perfil');
            guardar({ ...obtener(), usuario: u });
        } catch { /* un 401 ya borró la sesión; otros errores (sin conexión) se ignoran */ }
        renderMenu();
    };

    return {
        $, escapar, api, ErrorApi, usuario, esAdmin, logout, exigir, cargando, abrirLogin, ESTADOS_ORDEN, badgeEstado,
        renderMenu, validarEnSegundoPlano, ICONO_USUARIO,
    };
})();
