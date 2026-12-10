const Producto = require('../models/Producto');

// Lista productos y permite buscar por nombre o filtrar por categoria.
const listarProductos = async (req, res) => {
    try {
        const { buscar, categoria } = req.query;
        const filtros = {};

        if (buscar) {
            filtros.nombre = { $regex: buscar, $options: 'i' };
        }

        if (categoria) {
            filtros.categoria = categoria;
        }

        const productos = await Producto.find(filtros).sort({ fechaCreacion: -1 });
        res.status(200).json(productos);
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudieron consultar los productos' });
    }
};

// Consulta un producto por su identificador.
const obtenerProducto = async (req, res) => {
    try {
        const producto = await Producto.findById(req.params.id);

        if (!producto) {
            return res.status(404).json({ mensaje: 'Producto no encontrado' });
        }

        res.status(200).json(producto);
    } catch (error) {
        res.status(400).json({ mensaje: 'Identificador de producto no valido' });
    }
};

// Crea un producto. Esta ruta esta protegida para administradores.
const crearProducto = async (req, res) => {
    try {
        const { nombre, descripcion, precio, categoria, stock, imagen } = req.body;
        const producto = await Producto.create({
            nombre, descripcion, precio, categoria, stock, imagen
        });
        res.status(201).json({ mensaje: 'Producto creado correctamente', producto });
    } catch (error) {
        res.status(400).json({ mensaje: 'No se pudo crear el producto', error: error.message });
    }
};

// Actualiza los datos de un producto.
const actualizarProducto = async (req, res) => {
    try {
        const producto = await Producto.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!producto) {
            return res.status(404).json({ mensaje: 'Producto no encontrado' });
        }

        res.status(200).json({ mensaje: 'Producto actualizado', producto });
    } catch (error) {
        res.status(400).json({ mensaje: 'No se pudo actualizar el producto', error: error.message });
    }
};

// Elimina un producto.
const eliminarProducto = async (req, res) => {
    try {
        const producto = await Producto.findByIdAndDelete(req.params.id);

        if (!producto) {
            return res.status(404).json({ mensaje: 'Producto no encontrado' });
        }

        res.status(200).json({ mensaje: 'Producto eliminado correctamente' });
    } catch (error) {
        res.status(400).json({ mensaje: 'No se pudo eliminar el producto' });
    }
};

module.exports = {
    listarProductos,
    obtenerProducto,
    crearProducto,
    actualizarProducto,
    eliminarProducto
};
