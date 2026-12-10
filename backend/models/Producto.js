const mongoose = require('mongoose');

const productoSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre es obligatorio'],
        trim: true
    },
    descripcion: {
        type: String,
        required: [true, 'La descripcion es obligatoria']
    },
    precio: {
        type: Number,
        required: true,
        min: [0.01, 'El precio debe ser mayor que cero']
    },
    categoria: {
        type: String,
        required: true,
        enum: [
            'Procesadores',
            'Tarjetas madres',
            'Memorias RAM',
            'Discos duros',
            'Tarjetas graficas',
            'Fuentes de poder',
            'Case'
        ]
    },
    stock: {
        type: Number,
        required: true,
        min: [0, 'El stock no puede ser negativo'],
        validate: {
            validator: Number.isInteger,
            message: 'El stock debe ser un numero entero'
        }
    },
    imagen: {
        type: String,
        required: [true, 'La imagen es obligatoria']
    },
    fechaCreacion: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Producto', productoSchema);
