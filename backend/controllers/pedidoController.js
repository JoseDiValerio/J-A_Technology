const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');

// Crea el pedido usando los precios reales guardados en MongoDB.
const crearPedido = async (req, res) => {
    try {
        const { items } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ mensaje: 'El carrito esta vacio' });
        }

        const itemsPedido = [];
        let total = 0;

        // Primero comprobamos todos los productos y sus existencias.
        for (const item of items) {
            const cantidad = Number(item.cantidad);

            if (!Number.isInteger(cantidad) || cantidad < 1) {
                return res.status(400).json({ mensaje: 'La cantidad de cada producto debe ser un entero mayor que cero' });
            }

            const producto = await Producto.findById(item.producto);

            if (!producto) {
                return res.status(404).json({ mensaje: 'Uno de los productos ya no existe' });
            }

            if (producto.stock < cantidad) {
                return res.status(400).json({ mensaje: `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}` });
            }

            itemsPedido.push({
                producto: producto._id,
                nombre: producto.nombre,
                precio: producto.precio,
                cantidad
            });

            total += producto.precio * cantidad;
        }

        // Descontamos las existencias despues de validar todo el carrito.
        for (const item of itemsPedido) {
            await Producto.findByIdAndUpdate(item.producto, {
                $inc: { stock: -item.cantidad }
            });
        }

        const pedido = await Pedido.create({
            usuario: req.usuario.id,
            items: itemsPedido,
            total
        });

        res.status(201).json({ mensaje: 'Pedido realizado correctamente', pedido });
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudo realizar el pedido', error: error.message });
    }
};

// Un cliente consulta unicamente sus pedidos.
const misPedidos = async (req, res) => {
    try {
        const pedidos = await Pedido.find({ usuario: req.usuario.id })
            .sort({ fecha: -1 });
        res.status(200).json(pedidos);
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudo consultar el historial' });
    }
};

// El administrador consulta todos los pedidos.
const listarPedidos = async (req, res) => {
    try {
        const pedidos = await Pedido.find()
            .populate('usuario', 'nombre email')
            .sort({ fecha: -1 });
        res.status(200).json(pedidos);
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudieron consultar los pedidos' });
    }
};


// El cliente solo puede modificar su pedido mientras siga pendiente.
const actualizarPedido = async (req, res) => {
    try {
        const pedido = await Pedido.findOne({ _id: req.params.id, usuario: req.usuario.id });
        if (!pedido) return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        if (pedido.estado !== 'pendiente') {
            return res.status(400).json({ mensaje: 'Solo puedes editar pedidos pendientes' });
        }

        const { items } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ mensaje: 'El pedido debe contener al menos un producto' });
        }

        // Consolidar productos repetidos y validar cantidades.
        const cantidades = new Map();
        for (const item of items) {
            const cantidad = Number(item.cantidad);
            if (!item.producto || !Number.isInteger(cantidad) || cantidad < 1) {
                return res.status(400).json({ mensaje: 'Revisa los productos y sus cantidades' });
            }
            cantidades.set(String(item.producto), (cantidades.get(String(item.producto)) || 0) + cantidad);
        }

        const anteriores = new Map();
        pedido.items.forEach(item => anteriores.set(String(item.producto), (anteriores.get(String(item.producto)) || 0) + item.cantidad));

        const nuevosItems = [];
        let total = 0;
        for (const [id, cantidad] of cantidades) {
            const producto = await Producto.findById(id);
            if (!producto) return res.status(404).json({ mensaje: 'Uno de los productos ya no existe' });
            const disponibleIncluyendoReserva = producto.stock + (anteriores.get(id) || 0);
            if (disponibleIncluyendoReserva < cantidad) {
                return res.status(400).json({ mensaje: `Stock insuficiente para ${producto.nombre}. Disponible: ${disponibleIncluyendoReserva}` });
            }
            nuevosItems.push({ producto: producto._id, nombre: producto.nombre, precio: producto.precio, cantidad });
            total += producto.precio * cantidad;
        }

        // Devolver las unidades del pedido anterior y reservar las nuevas.
        for (const [id, cantidad] of anteriores) {
            await Producto.findByIdAndUpdate(id, { $inc: { stock: cantidad } });
        }
        for (const item of nuevosItems) {
            await Producto.findByIdAndUpdate(item.producto, { $inc: { stock: -item.cantidad } });
        }

        pedido.items = nuevosItems;
        pedido.total = total;
        await pedido.save();
        res.status(200).json({ mensaje: 'Pedido actualizado correctamente', pedido });
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudo actualizar el pedido', error: error.message });
    }
};

// Cancelar un pedido pendiente y devolver sus unidades al inventario.
const cancelarPedido = async (req, res) => {
    try {
        const pedido = await Pedido.findOne({ _id: req.params.id, usuario: req.usuario.id });
        if (!pedido) return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        if (pedido.estado !== 'pendiente') {
            return res.status(400).json({ mensaje: 'Solo puedes cancelar pedidos pendientes' });
        }
        for (const item of pedido.items) {
            await Producto.findByIdAndUpdate(item.producto, { $inc: { stock: item.cantidad } });
        }
        pedido.estado = 'cancelado';
        await pedido.save();
        res.status(200).json({ mensaje: 'Pedido cancelado correctamente', pedido });
    } catch (error) {
        res.status(500).json({ mensaje: 'No se pudo cancelar el pedido', error: error.message });
    }
};

// El administrador actualiza el estado de un pedido.
const cambiarEstado = async (req, res) => {
    try {
        const { estado } = req.body;
        const estadosPermitidos = ['pendiente', 'enviado', 'entregado', 'cancelado'];

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({ mensaje: 'Estado no valido' });
        }

        const pedido = await Pedido.findByIdAndUpdate(
            req.params.id,
            { estado },
            { new: true, runValidators: true }
        );

        if (!pedido) {
            return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        }

        res.status(200).json({ mensaje: 'Estado actualizado', pedido });
    } catch (error) {
        res.status(400).json({ mensaje: 'No se pudo actualizar el estado' });
    }
};

module.exports = { crearPedido, misPedidos, listarPedidos, actualizarPedido, cancelarPedido, cambiarEstado };
