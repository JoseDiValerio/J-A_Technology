const Usuario = require('../models/Usuario');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Registra una cuenta nueva. Todas las cuentas publicas son clientes.
const registrar = async (req, res) => {
    try {
        const { nombre, email, password } = req.body;

        if (!nombre || !email || !password) {
            return res.status(400).json({ mensaje: 'Completa todos los campos' });
        }

        if (password.length < 6) {
            return res.status(400).json({ mensaje: 'La contrasena debe tener al menos 6 caracteres' });
        }

        const correoExiste = await Usuario.findOne({ email: email.toLowerCase() });
        if (correoExiste) {
            return res.status(409).json({ mensaje: 'Ese correo ya esta registrado' });
        }

        const passwordEncriptada = await bcrypt.hash(password, 10);

        const usuario = await Usuario.create({
            nombre,
            email,
            password: passwordEncriptada,
            rol: 'cliente'
        });

        return res.status(201).json({
            mensaje: 'Cuenta creada correctamente',
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol
            }
        });
    } catch (error) {
        return res.status(500).json({ mensaje: 'No se pudo registrar el usuario', error: error.message });
    }
};

// Verifica el correo y la contrasena, y entrega un token JWT.
const iniciarSesion = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ mensaje: 'Escribe tu correo y contrasena' });
        }

        const usuario = await Usuario.findOne({ email: email.toLowerCase() }).select('+password');

        if (!usuario) {
            return res.status(401).json({ mensaje: 'Correo o contrasena incorrectos' });
        }

        const passwordCorrecta = await bcrypt.compare(password, usuario.password);
        if (!passwordCorrecta) {
            return res.status(401).json({ mensaje: 'Correo o contrasena incorrectos' });
        }

        const token = jwt.sign(
            { id: usuario._id, nombre: usuario.nombre, rol: usuario.rol },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        return res.status(200).json({
            mensaje: 'Sesion iniciada correctamente',
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol
            }
        });
    } catch (error) {
        return res.status(500).json({ mensaje: 'No se pudo iniciar sesion', error: error.message });
    }
};

module.exports = { registrar, iniciarSesion };
