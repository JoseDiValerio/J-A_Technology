const API_URL = 'http://localhost:5000';

export const imagenUrl = (ruta) => {
    if (!ruta) return '';
    if (ruta.startsWith('http')) return ruta;
    return `${API_URL}${ruta.startsWith('/') ? ruta : `/${ruta}`}`;
};

export const api = async (ruta, opciones = {}, token = '') => {
    const encabezados = { ...(opciones.headers || {}) };

    if (opciones.body && !encabezados['Content-Type']) {
        encabezados['Content-Type'] = 'application/json';
    }

    if (token) {
        encabezados.Authorization = `Bearer ${token}`;
    }

    const respuesta = await fetch(`${API_URL}${ruta}`, {
        ...opciones,
        headers: encabezados
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
        throw new Error(datos.mensaje || 'Ocurrio un error en la solicitud');
    }

    return datos;
};
