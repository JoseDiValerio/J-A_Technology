const jwt = require('jsonwebtoken');

// Comprueba que la peticion tenga un token valido.
const verificarToken = (req, res, next) => {
    const encabezado = req.headers.authorization;

    if (!encabezado || !encabezado.startsWith('Bearer ')) {
        return res.status(401).json({ mensaje: 'Debes iniciar sesion' });
    }

    const token = encabezado.split(' ')[1];

    try {
        const datos = jwt.verify(token, process.env.JWT_SECRET);
        req.usuario = datos;
        next();
    } catch (error) {
        return res.status(401).json({ mensaje: 'Token invalido o vencido' });
    }
};

module.exports = verificarToken;
