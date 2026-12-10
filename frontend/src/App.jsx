import React, { useEffect, useMemo, useState } from 'react';
import { api, imagenUrl } from './services/api';
import logo from './assets/logo-ja.png';
import './App.css';

const categorias = [
    'Todas', 'Procesadores', 'Tarjetas madres', 'Memorias RAM',
    'Discos duros', 'Tarjetas graficas', 'Fuentes de poder', 'Case'
];

const formatoPrecio = (valor) =>
    new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 0 }).format(valor);

function App() {
    const [productos, setProductos] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [categoria, setCategoria] = useState('Todas');
    const paginasValidas = ['tienda', 'login', 'carrito', 'pedidos', 'admin'];
    const [pagina, setPagina] = useState(() => {
        const hash = window.location.hash.replace('#', '');
        const guardada = localStorage.getItem('jda_pagina');
        const inicial = paginasValidas.includes(guardada) ? guardada : hash;
        return paginasValidas.includes(inicial) ? inicial : 'tienda';
    });
    const [pedidoEnEdicion, setPedidoEnEdicion] = useState(null);
    const [productoSeleccionado, setProductoSeleccionado] = useState(null);
    const [carrito, setCarrito] = useState(() => JSON.parse(localStorage.getItem('jd_carrito') || '[]'));
    const [usuario, setUsuario] = useState(() => JSON.parse(localStorage.getItem('jd_usuario') || 'null'));
    const [token, setToken] = useState(() => localStorage.getItem('jd_token') || '');
    const [mensaje, setMensaje] = useState('');
    const [cargando, setCargando] = useState(false);
    const [pedidos, setPedidos] = useState([]);
    const [productosAdmin, setProductosAdmin] = useState([]);
    const [pedidosAdmin, setPedidosAdmin] = useState([]);
    const [editando, setEditando] = useState(null);

    const [formAuth, setFormAuth] = useState({ nombre: '', email: '', password: '' });
    const [modoRegistro, setModoRegistro] = useState(false);
    const [formProducto, setFormProducto] = useState({
        nombre: '', descripcion: '', precio: '', categoria: 'Procesadores',
        stock: '', imagen: '/uploads/procesador.png'
    });

    useEffect(() => {
        cargarProductos();
    }, []);

    // Al restaurar una sección después de F5, vuelve a cargar sus datos privados.
    useEffect(() => {
        if (pagina === 'pedidos' && token) {
            cargarPedidos();
            cargarProductos();
        }
        if (pagina === 'admin' && token && usuario?.rol === 'admin') {
            cargarAdmin();
        }
    }, [pagina, token, usuario?.rol]);

    useEffect(() => {
        if (pagina === 'pedidos' && !token) setPagina('tienda');
        if (pagina === 'admin' && usuario?.rol !== 'admin') setPagina('tienda');
    }, [pagina, token, usuario?.rol]);

    // Guarda la sección actual en URL y localStorage para restaurarla incluso si el navegador pierde el hash.
    useEffect(() => {
        localStorage.setItem('jda_pagina', pagina);
        const destino = `${window.location.pathname}${window.location.search}#${pagina}`;
        if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== destino) {
            window.history.replaceState({ pagina }, '', destino);
        }
    }, [pagina]);

    useEffect(() => {
        const sincronizarPagina = () => {
            const hash = window.location.hash.replace('#', '');
            const guardada = localStorage.getItem('jda_pagina');
            const destino = paginasValidas.includes(hash) ? hash : guardada;
            if (paginasValidas.includes(destino)) setPagina(destino);
        };
        window.addEventListener('hashchange', sincronizarPagina);
        window.addEventListener('popstate', sincronizarPagina);
        return () => {
            window.removeEventListener('hashchange', sincronizarPagina);
            window.removeEventListener('popstate', sincronizarPagina);
        };
    }, []);

    useEffect(() => {
        localStorage.setItem('jd_carrito', JSON.stringify(carrito));
    }, [carrito]);

    const totalCarrito = useMemo(
        () => carrito.reduce((total, item) => total + item.precio * item.cantidad, 0),
        [carrito]
    );

    async function cargarProductos() {
        try {
            const datos = await api('/productos');
            setProductos(datos);
        } catch (error) {
            setMensaje(error.message);
        }
    }

    async function cargarPedidos() {
        try {
            const datos = await api('/pedidos/mis-pedidos', {}, token);
            setPedidos(datos);
        } catch (error) {
            setMensaje(error.message);
        }
    }

    async function cargarAdmin() {
        try {
            const [listaProductos, listaPedidos] = await Promise.all([
                api('/productos'),
                api('/pedidos', {}, token)
            ]);
            setProductosAdmin(listaProductos);
            setPedidosAdmin(listaPedidos);
        } catch (error) {
            setMensaje(error.message);
        }
    }

    function guardarSesion(datos) {
        setToken(datos.token);
        setUsuario(datos.usuario);
        localStorage.setItem('jd_token', datos.token);
        localStorage.setItem('jd_usuario', JSON.stringify(datos.usuario));
        setPagina('tienda');
        setMensaje(`Bienvenido, ${datos.usuario.nombre}`);
    }

    async function enviarAuth(e) {
        e.preventDefault();
        setCargando(true);
        try {
            const ruta = modoRegistro ? '/auth/registro' : '/auth/login';
            const datos = await api(ruta, {
                method: 'POST',
                body: JSON.stringify(formAuth)
            });

            if (modoRegistro) {
                setMensaje('Cuenta creada. Ahora puedes iniciar sesion.');
                setModoRegistro(false);
                setFormAuth({ nombre: '', email: formAuth.email, password: '' });
            } else {
                guardarSesion(datos);
            }
        } catch (error) {
            setMensaje(error.message);
        } finally {
            setCargando(false);
        }
    }

    function cerrarSesion() {
        setToken('');
        setUsuario(null);
        localStorage.removeItem('jd_token');
        localStorage.removeItem('jd_usuario');
        setPagina('tienda');
        setMensaje('Sesion cerrada');
    }

    function agregarCarrito(producto) {
        if (producto.stock < 1) {
            setMensaje('Este producto no tiene existencias');
            return;
        }

        setCarrito(actual => {
            const existe = actual.find(item => item._id === producto._id);
            if (existe) {
                if (existe.cantidad >= producto.stock) {
                    setMensaje('No hay mas unidades disponibles');
                    return actual;
                }
                return actual.map(item =>
                    item._id === producto._id ? { ...item, cantidad: item.cantidad + 1 } : item
                );
            }

            return [...actual, { ...producto, cantidad: 1 }];
        });
        setMensaje('Producto agregado al carrito');
    }

    function cambiarCantidad(id, cantidad) {
        const numero = Number(cantidad);
        const producto = carrito.find(item => item._id === id);
        if (!producto) return;

        if (numero < 1) {
            quitarCarrito(id);
            return;
        }

        if (numero > producto.stock) {
            setMensaje(`Solo hay ${producto.stock} unidades disponibles`);
            return;
        }

        setCarrito(actual => actual.map(item =>
            item._id === id ? { ...item, cantidad: numero } : item
        ));
    }

    function quitarCarrito(id) {
        setCarrito(actual => actual.filter(item => item._id !== id));
    }

    async function realizarPedido() {
        if (!usuario) {
            setPagina('login');
            setMensaje('Inicia sesion para realizar tu pedido');
            return;
        }

        if (carrito.length === 0) return;

        setCargando(true);
        try {
            const datos = await api('/pedidos', {
                method: 'POST',
                body: JSON.stringify({
                    items: carrito.map(item => ({
                        producto: item._id,
                        cantidad: item.cantidad
                    }))
                })
            }, token);

            setCarrito([]);
            setMensaje(datos.mensaje);
            setPagina('pedidos');
            cargarPedidos();
            cargarProductos();
        } catch (error) {
            setMensaje(error.message);
            cargarProductos();
        } finally {
            setCargando(false);
        }
    }

    function abrirAdmin() {
        setPagina('admin');
        cargarAdmin();
        setEditando(null);
    }

    function editarProducto(producto) {
        setEditando(producto._id);
        setFormProducto({
            nombre: producto.nombre,
            descripcion: producto.descripcion,
            precio: producto.precio,
            categoria: producto.categoria,
            stock: producto.stock,
            imagen: producto.imagen
        });
    }

    async function guardarProducto(e) {
        e.preventDefault();
        try {
            const ruta = editando ? `/productos/${editando}` : '/productos';
            await api(ruta, {
                method: editando ? 'PUT' : 'POST',
                body: JSON.stringify({
                    ...formProducto,
                    precio: Number(formProducto.precio),
                    stock: Number(formProducto.stock)
                })
            }, token);

            setMensaje(editando ? 'Producto actualizado' : 'Producto creado');
            setEditando(null);
            setFormProducto({
                nombre: '', descripcion: '', precio: '', categoria: 'Procesadores',
                stock: '', imagen: '/uploads/procesador.png'
            });
            cargarAdmin();
            cargarProductos();
        } catch (error) {
            setMensaje(error.message);
        }
    }

    async function eliminarProducto(id) {
        if (!window.confirm('¿Seguro que deseas eliminar este producto?')) return;
        try {
            await api(`/productos/${id}`, { method: 'DELETE' }, token);
            setMensaje('Producto eliminado');
            cargarAdmin();
            cargarProductos();
        } catch (error) {
            setMensaje(error.message);
        }
    }

    async function cambiarEstado(id, estado) {
        try {
            await api(`/pedidos/${id}/estado`, {
                method: 'PUT',
                body: JSON.stringify({ estado })
            }, token);
            setMensaje('Estado del pedido actualizado');
            cargarAdmin();
        } catch (error) {
            setMensaje(error.message);
        }
    }

    function irPedidos() {
        setPagina('pedidos');
        cargarPedidos();
        cargarProductos();
    }

    function iniciarEdicionPedido(pedido) {
        setPedidoEnEdicion({
            id: pedido._id,
            items: pedido.items.map(item => {
                const id = typeof item.producto === 'object' ? item.producto._id : item.producto;
                const productoActual = productos.find(producto => producto._id === id);
                // El stock actual ya descuenta las unidades reservadas por este pedido.
                const stockDisponible = productoActual ? productoActual.stock + item.cantidad : item.cantidad;
                return { producto: id, nombre: item.nombre, cantidad: item.cantidad, stockDisponible };
            })
        });
    }

    function cambiarCantidadPedido(productoId, cantidad) {
        const numero = Number(cantidad);
        const lineaActual = pedidoEnEdicion?.items.find(item => item.producto === productoId);
        if (!lineaActual) return;
        if (numero > lineaActual.stockDisponible) {
            setPedidoEnEdicion(actual => ({
                ...actual,
                items: actual.items.map(item => item.producto === productoId ? { ...item, cantidad: item.stockDisponible } : item)
            }));
            setMensaje(`Límite de stock alcanzado. Unidades disponibles: ${lineaActual.stockDisponible}.`);
            return;
        }
        setPedidoEnEdicion(actual => ({
            ...actual,
            items: actual.items.map(item => item.producto === productoId ? { ...item, cantidad: numero } : item)
        }));
    }

    async function guardarEdicionPedido() {
        if (!pedidoEnEdicion || pedidoEnEdicion.items.some(item => !Number.isInteger(item.cantidad) || item.cantidad < 1)) {
            setMensaje('Las cantidades deben ser números enteros mayores que cero');
            return;
        }
        try {
            const datos = await api(`/pedidos/${pedidoEnEdicion.id}`, {
                method: 'PUT',
                body: JSON.stringify({ items: pedidoEnEdicion.items.map(item => ({ producto: item.producto, cantidad: item.cantidad })) })
            }, token);
            setMensaje(datos.mensaje);
            setPedidoEnEdicion(null);
            cargarPedidos();
            cargarProductos();
        } catch (error) { setMensaje(error.message); }
    }

    async function cancelarPedidoCliente(id) {
        if (!window.confirm('¿Deseas cancelar este pedido pendiente?')) return;
        try {
            const datos = await api(`/pedidos/${id}`, { method: 'DELETE' }, token);
            setMensaje(datos.mensaje);
            setPedidoEnEdicion(null);
            cargarPedidos();
            cargarProductos();
        } catch (error) { setMensaje(error.message); }
    }

    const productosFiltrados = productos.filter(producto => {
        const coincideNombre = producto.nombre.toLowerCase().includes(busqueda.toLowerCase());
        const coincideCategoria = categoria === 'Todas' || producto.categoria === categoria;
        return coincideNombre && coincideCategoria;
    });

    return (
        <div className="app">
            <header className="topbar">
                <div className="topbar-inner">
                    <button className="brand" onClick={() => setPagina('tienda')} aria-label="Ir a la tienda">
                        <img src={logo} alt="J&A Technology" />
                    </button>

                    <nav className="navigation">
                        <button className={pagina === 'tienda' ? 'nav-link active' : 'nav-link'} onClick={() => setPagina('tienda')}>Tienda</button>
                        {usuario && <button className="nav-link" onClick={irPedidos}>Mis pedidos</button>}
                        {usuario?.rol === 'admin' && <button className="nav-link" onClick={abrirAdmin}>Administración</button>}
                    </nav>

                    <div className="header-actions">
                        <button className="cart-button" onClick={() => setPagina('carrito')}>
                            <span>Carrito</span><b>{carrito.reduce((s, p) => s + p.cantidad, 0)}</b>
                        </button>
                        {usuario ? (
                            <div className="user-area">
                                <span className="user-name">{usuario.nombre.split(' ')[0]}</span>
                                <button className="outline-button small" onClick={cerrarSesion}>Salir</button>
                            </div>
                        ) : (
                            <button className="primary-button small" onClick={() => setPagina('login')}>Ingresar</button>
                        )}
                    </div>
                </div>
            </header>

            {mensaje && (
                <div className={`notice ${mensaje.includes('Límite de stock alcanzado') || mensaje.includes('Stock insuficiente') ? 'notice-alert' : ''}`}>
                    <span>{mensaje}</span>
                    <button onClick={() => setMensaje('')}>×</button>
                </div>
            )}

            <main>
                {pagina === 'tienda' && (
                    <>
                        <section className="hero">
                            <div className="hero-copy">
                                <span className="eyebrow">TECNOLOGÍA PARA LLEGAR MÁS LEJOS</span>
                                <h1>Construye tu PC.<br /><span>Potencia tus ideas.</span></h1>
                                <p>Impulsa tu mundo digital con tecnología de calidad. Encuentra los componentes ideales para llevar tu computadora al siguiente nivel.</p>
                                <button className="primary-button" onClick={() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })}>Explorar productos</button>
                            </div>
                            <div className="hero-art">
                                <img src={imagenUrl('/uploads/principal.png')} alt="J&A Technology" />
                                <div className="hero-tag"><strong>J&A</strong><span>TECHNOLOGY STORE</span></div>
                            </div>
                        </section>

                        <section className="category-section">
                            <div className="section-heading">
                                <div><span className="eyebrow">ENCUENTRA LO QUE BUSCAS</span><h2>Explora por categoría</h2></div>
                            </div>
                            <div className="category-grid">
                                {categorias.slice(1).map(cat => (
                                    <button key={cat} className={categoria === cat ? 'category-card selected' : 'category-card'} onClick={() => { setCategoria(cat); document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' }); }}>
                                        <span>{cat}</span>
                                        <small>Ver productos</small>
                                    </button>
                                ))}
                            </div>
                        </section>

                        <section id="catalogo" className="catalog-section">
                            <div className="section-heading catalog-heading">
                                <div><span className="eyebrow">NUESTRO CATÁLOGO</span><h2>Componentes destacados</h2></div>
                                <span className="product-count">{productosFiltrados.length} productos</span>
                            </div>

                            <div className="filters">
                                <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar por nombre..." />
                                <select value={categoria} onChange={e => setCategoria(e.target.value)}>
                                    {categorias.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                                {categoria !== 'Todas' && <button className="text-button" onClick={() => setCategoria('Todas')}>Limpiar filtro</button>}
                            </div>

                            {productosFiltrados.length ? (
                                <div className="product-grid">
                                    {productosFiltrados.map(producto => (
                                        <article className="product-card" key={producto._id}>
                                            <button className="product-image" onClick={() => setProductoSeleccionado(producto)}>
                                                <img src={imagenUrl(producto.imagen)} alt={producto.nombre} />
                                                <span className="category-pill">{producto.categoria}</span>
                                            </button>
                                            <div className="product-info">
                                                <h3>{producto.nombre}</h3>
                                                <p>{producto.descripcion}</p>
                                                <div className="product-bottom">
                                                    <div><strong>{formatoPrecio(producto.precio)}</strong><small>{producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}</small></div>
                                                    <button className="add-button" disabled={producto.stock < 1} onClick={() => agregarCarrito(producto)}>+</button>
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            ) : <div className="empty-state"><h3>No encontramos productos</h3><p>Prueba con otra búsqueda o categoría.</p></div>}
                        </section>
                    </>
                )}

                {pagina === 'login' && (
                    <section className="auth-layout">
                        <div className="auth-art"><img src={imagenUrl('/uploads/principal.png')} alt="J&A Technology" /><h2>Tu próximo upgrade comienza aquí.</h2><p>Accede a J&A Technology y encuentra los componentes para tu equipo.</p></div>
                        <form className="auth-card" onSubmit={enviarAuth}>
                            <span className="eyebrow">{modoRegistro ? 'CREA TU CUENTA' : 'BIENVENIDO DE NUEVO'}</span>
                            <h2>{modoRegistro ? 'Regístrate' : 'Iniciar sesión'}</h2>
                            {modoRegistro && <label>Nombre completo<input required value={formAuth.nombre} onChange={e => setFormAuth({ ...formAuth, nombre: e.target.value })} placeholder="Tu nombre" /></label>}
                            <label>Correo electrónico<input required type="email" value={formAuth.email} onChange={e => setFormAuth({ ...formAuth, email: e.target.value })} placeholder="correo@ejemplo.com" /></label>
                            <label>Contraseña<input required minLength="6" type="password" value={formAuth.password} onChange={e => setFormAuth({ ...formAuth, password: e.target.value })} placeholder="Mínimo 6 caracteres" /></label>
                            <button className="primary-button full" disabled={cargando}>{cargando ? 'Procesando...' : modoRegistro ? 'Crear cuenta' : 'Ingresar'}</button>
                            <p className="switch-auth">{modoRegistro ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'} <button type="button" onClick={() => setModoRegistro(!modoRegistro)}>{modoRegistro ? 'Inicia sesión' : 'Regístrate'}</button></p>
                        </form>
                    </section>
                )}

                {pagina === 'carrito' && (
                    <section className="page-section">
                        <div className="section-heading"><div><span className="eyebrow">TU COMPRA</span><h2>Carrito de compras</h2></div></div>
                        {carrito.length === 0 ? <div className="empty-state"><h3>Tu carrito está vacío</h3><p>Agrega componentes desde nuestro catálogo.</p><button className="primary-button" onClick={() => setPagina('tienda')}>Ir a la tienda</button></div> : (
                            <div className="cart-layout">
                                <div className="cart-list">
                                    {carrito.map(item => (
                                        <div className="cart-item" key={item._id}>
                                            <img src={imagenUrl(item.imagen)} alt={item.nombre} />
                                            <div className="cart-item-info"><h3>{item.nombre}</h3><strong>{formatoPrecio(item.precio)}</strong><button className="text-button" onClick={() => quitarCarrito(item._id)}>Quitar</button></div>
                                            <input aria-label={`Cantidad de ${item.nombre}`} type="number" min="1" max={item.stock} value={item.cantidad} onChange={e => cambiarCantidad(item._id, e.target.value)} />
                                            <b>{formatoPrecio(item.precio * item.cantidad)}</b>
                                        </div>
                                    ))}
                                </div>
                                <aside className="summary-card"><h3>Resumen del pedido</h3><div><span>Subtotal</span><b>{formatoPrecio(totalCarrito)}</b></div><div><span>Envío</span><b>Por coordinar</b></div><hr /><div className="summary-total"><span>Total</span><strong>{formatoPrecio(totalCarrito)}</strong></div><button className="primary-button full" disabled={cargando} onClick={realizarPedido}>{cargando ? 'Procesando...' : 'Realizar pedido'}</button><small>El total definitivo se calcula nuevamente en el servidor.</small></aside>
                            </div>
                        )}
                    </section>
                )}

                {pagina === 'pedidos' && (
                    <section className="page-section">
                        <div className="section-heading"><div><span className="eyebrow">TU ACTIVIDAD</span><h2>Mis pedidos</h2></div></div>
                        {pedidos.length === 0 ? <div className="empty-state"><h3>Aún no tienes pedidos</h3><p>Cuando realices una compra, aparecerá aquí.</p></div> : (
                            <div className="orders-list">
                                {pedidos.map(pedido => {
                                    const enEdicion = pedidoEnEdicion?.id === pedido._id;
                                    return (
                                        <article className="order-card" key={pedido._id}>
                                            <div className="order-top">
                                                <div><small>Pedido #{pedido._id.slice(-7)}</small><h3>{new Date(pedido.fecha).toLocaleDateString('es-DO')}</h3></div>
                                                <span className={`status ${pedido.estado}`}>{pedido.estado}</span>
                                            </div>
                                            <div className="order-products">
                                                {pedido.items.map((item, i) => {
                                                    const id = typeof item.producto === 'object' ? item.producto._id : item.producto;
                                                    const linea = enEdicion ? pedidoEnEdicion.items.find(x => x.producto === id) : null;
                                                    return (
                                                        <div className="order-product-line" key={`${id}-${i}`}>
                                                            <div className="order-product-edit">
                                                                {enEdicion ? (linea ? <>
                                                                    <span>{item.nombre}</span>
                                                                    <input className="order-quantity" aria-label={`Cantidad de ${item.nombre}`} type="number" min="1" max={linea.stockDisponible} value={linea.cantidad} onChange={e => cambiarCantidadPedido(id, e.target.value)} />
                                                                    <button className="text-button" onClick={() => setPedidoEnEdicion(actual => ({ ...actual, items: actual.items.filter(x => x.producto !== id) }))}>Quitar</button>
                                                                    {linea.cantidad >= linea.stockDisponible && <small className="stock-warning">Límite de stock alcanzado. Unidades disponibles: {linea.stockDisponible}.</small>}
                                                                </> : <span>{item.nombre} (se eliminará)</span>) : <span>{item.cantidad} × {item.nombre}</span>}
                                                            </div>
                                                            <b>{formatoPrecio(item.precio * (enEdicion ? (linea?.cantidad || 0) : item.cantidad))}</b>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            <div className="order-total">
                                                <span>Total {enEdicion ? '(se recalculará al guardar)' : ''}</span>
                                                <strong>{formatoPrecio(enEdicion ? pedido.items.reduce((sum, item) => {
                                                    const id = typeof item.producto === 'object' ? item.producto._id : item.producto;
                                                    const linea = pedidoEnEdicion.items.find(x => x.producto === id);
                                                    return sum + item.precio * (linea?.cantidad || 0);
                                                }, 0) : pedido.total)}</strong>
                                            </div>
                                            {pedido.estado === 'pendiente' && <div className="order-actions">
                                                {enEdicion ? <>
                                                    <button className="primary-button small" onClick={guardarEdicionPedido}>Guardar cambios</button>
                                                    <button className="outline-button small" onClick={() => setPedidoEnEdicion(null)}>Descartar</button>
                                                </> : <button className="outline-button small" onClick={() => iniciarEdicionPedido(pedido)}>Editar pedido</button>}
                                                {!enEdicion && <button className="text-button danger-text" onClick={() => cancelarPedidoCliente(pedido._id)}>Cancelar pedido</button>}
                                            </div>}
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {pagina === 'admin' && usuario?.rol === 'admin' && (
                    <section className="page-section admin-section">
                        <div className="section-heading"><div><span className="eyebrow">CENTRO DE CONTROL</span><h2>Panel de administración</h2></div><button className="outline-button" onClick={cargarAdmin}>Actualizar datos</button></div>
                        <div className="admin-stats"><div><small>Productos registrados</small><strong>{productosAdmin.length}</strong></div><div><small>Pedidos recibidos</small><strong>{pedidosAdmin.length}</strong></div><div><small>Pedidos pendientes</small><strong>{pedidosAdmin.filter(p => p.estado === 'pendiente').length}</strong></div></div>

                        <div className="admin-grid">
                            <form className="admin-form" onSubmit={guardarProducto}>
                                <h3>{editando ? 'Editar producto' : 'Agregar producto'}</h3>
                                <label>Nombre<input required value={formProducto.nombre} onChange={e => setFormProducto({ ...formProducto, nombre: e.target.value })} /></label>
                                <label>Descripción<textarea required rows="3" value={formProducto.descripcion} onChange={e => setFormProducto({ ...formProducto, descripcion: e.target.value })} /></label>
                                <div className="form-row">
                                    <label>Precio (RD$)<input required type="number" min="0.01" step="0.01" value={formProducto.precio} onChange={e => setFormProducto({ ...formProducto, precio: e.target.value })} /></label>
                                    <label>Stock<input required type="number" min="0" step="1" value={formProducto.stock} onChange={e => setFormProducto({ ...formProducto, stock: e.target.value })} /></label>
                                </div>
                                <label>Categoría<select value={formProducto.categoria} onChange={e => setFormProducto({ ...formProducto, categoria: e.target.value })}>{categorias.slice(1).map(cat => <option key={cat}>{cat}</option>)}</select></label>
                                <label>Ruta o URL de imagen<input required value={formProducto.imagen} onChange={e => setFormProducto({ ...formProducto, imagen: e.target.value })} placeholder="/uploads/procesador.png" /></label>
                                <button className="primary-button full">{editando ? 'Guardar cambios' : 'Crear producto'}</button>
                                {editando && <button type="button" className="outline-button full" onClick={() => { setEditando(null); setFormProducto({ nombre: '', descripcion: '', precio: '', categoria: 'Procesadores', stock: '', imagen: '/uploads/procesador.png' }); }}>Cancelar edición</button>}
                            </form>

                            <div className="admin-table-wrap"><h3>Productos de la tienda</h3><div className="admin-product-list">{productosAdmin.map(p => <div className="admin-product" key={p._id}><img src={imagenUrl(p.imagen)} alt={p.nombre} /><div><b>{p.nombre}</b><small>{p.categoria} · Stock: {p.stock}</small><strong>{formatoPrecio(p.precio)}</strong></div><button className="mini-action" onClick={() => editarProducto(p)}>Editar</button><button className="mini-action danger" onClick={() => eliminarProducto(p._id)}>Eliminar</button></div>)}</div></div>
                        </div>

                        <div className="admin-orders"><h3>Gestión de pedidos</h3>{pedidosAdmin.length === 0 ? <p>No hay pedidos registrados todavía.</p> : pedidosAdmin.map(p => <div className="admin-order-card" key={p._id}><div className="admin-order"><div><b>#{p._id.slice(-7)} · {p.usuario?.nombre || 'Cliente'}</b><small>{p.usuario?.email || ''} · {new Date(p.fecha).toLocaleDateString('es-DO')} · {formatoPrecio(p.total)}</small></div><select value={p.estado} onChange={e => cambiarEstado(p._id, e.target.value)}><option value="pendiente">Pendiente</option><option value="enviado">Enviado</option><option value="entregado">Entregado</option><option value="cancelado">Cancelado</option></select></div><div className="admin-order-items"><b>Productos del pedido</b>{p.items.map((item, i) => <div key={i}><span>{item.cantidad} × {item.nombre}</span><strong>{formatoPrecio(item.precio * item.cantidad)}</strong></div>)}</div></div>)}</div>
                    </section>
                )}
            </main>

            <footer className="footer">
                <div className="footer-brand"><img src={logo} alt="J&A Technology" /><p>Componentes, tecnología y soluciones informáticas.</p></div>
                <div><b>J&A TECHNOLOGY</b><span>Tu próximo upgrade comienza aquí.</span><small>© {new Date().getFullYear()} J&A Technology. Proyecto final.</small></div>
            </footer>

            {productoSeleccionado && (
                <div className="modal-backdrop" onClick={() => setProductoSeleccionado(null)}>
                    <div className="product-modal" onClick={e => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => setProductoSeleccionado(null)}>×</button>
                        <img src={imagenUrl(productoSeleccionado.imagen)} alt={productoSeleccionado.nombre} />
                        <div><span className="eyebrow">{productoSeleccionado.categoria}</span><h2>{productoSeleccionado.nombre}</h2><p>{productoSeleccionado.descripcion}</p><strong>{formatoPrecio(productoSeleccionado.precio)}</strong><small>{productoSeleccionado.stock} unidades disponibles</small><button className="primary-button" onClick={() => { agregarCarrito(productoSeleccionado); setProductoSeleccionado(null); }}>Agregar al carrito</button></div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;
