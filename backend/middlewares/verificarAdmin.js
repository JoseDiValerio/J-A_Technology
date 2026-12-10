// Solo permite continuar si el usuario tiene el rol administrador.
const verificarAdmin = (req, res, next) => {
    if (!req.usuario || req.usuario.rol !== 'admin') {
        return res.status(403).json({ mensaje: 'Acceso exclusivo para administradores' });
    }

    next();
};

module.exports = verificarAdmin;
