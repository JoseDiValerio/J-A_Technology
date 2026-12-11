require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const conectarDB = require('./config/database');
const Usuario = require('./models/Usuario');
const Producto = require('./models/Producto');
const Pedido = require('./models/Pedido');

const productos = [
    {
        nombre: 'AMD Ryzen 7 5700X',
        descripcion: 'Procesador de 8 nucleos y 16 hilos para equipos de alto rendimiento.',
        precio: 10990, categoria: 'Procesadores', stock: 12, imagen: '/uploads/procesador.png'
    },
    {
        nombre: 'Motherboard B550M',
        descripcion: 'Tarjeta madre Micro ATX con soporte para procesadores AMD Ryzen compatibles.',
        precio: 7490, categoria: 'Tarjetas madres', stock: 8, imagen: '/uploads/tarjeta-madre.png'
    },
    {
        nombre: 'Memoria RAM DDR4 16GB',
        descripcion: 'Modulo de memoria DDR4 de 16 GB para computadoras de escritorio.',
        precio: 2890, categoria: 'Memorias RAM', stock: 20, imagen: '/uploads/memoria-ram.png'
    },
    {
        nombre: 'SSD NVMe 1TB',
        descripcion: 'Unidad de almacenamiento de 1 TB para iniciar el sistema y abrir aplicaciones rapidamente.',
        precio: 4590, categoria: 'Discos duros', stock: 15, imagen: '/uploads/disco-duro.png'
    },
    {
        nombre: 'Tarjeta grafica GeForce RTX',
        descripcion: 'Tarjeta grafica dedicada para juegos, creacion de contenido y aplicaciones 3D.',
        precio: 24990, categoria: 'Tarjetas graficas', stock: 5, imagen: '/uploads/tarjeta-grafica.png'
    },
    {
        nombre: 'Fuente de poder 650W',
        descripcion: 'Fuente de alimentacion de 650 W para equipos de escritorio.',
        precio: 4290, categoria: 'Fuentes de poder', stock: 10, imagen: '/uploads/fuente-poder.png'
    },
    {
        nombre: 'Case ATX Airflow',
        descripcion: 'Gabinete ATX con espacio para ventiladores y componentes de tamano completo.',
        precio: 5190, categoria: 'Case', stock: 7, imagen: '/uploads/case.png'
    }
];

const sembrar = async () => {
    try {
        await conectarDB();

        // Limpiamos las colecciones para evitar registros duplicados.
        await Pedido.deleteMany({});
        await Producto.deleteMany({});
        await Usuario.deleteMany({});

        await Producto.insertMany(productos);

        const passwordAdmin = await bcrypt.hash('admin123', 10);
        const passwordCliente = await bcrypt.hash('cliente123', 10);

        await Usuario.create([
            {
                nombre: 'Administrador J&A',
                email: 'admin@jatechnology.com',
                password: passwordAdmin,
                rol: 'admin'
            },
            {
                nombre: 'Cliente de prueba',
                email: 'cliente@jatechnology.com',
                password: passwordCliente,
                rol: 'cliente'
            }
        ]);

        console.log('Datos de prueba creados correctamente');
        console.log('Administrador: admin@jatechnology.com / admin123');
        console.log('Cliente: cliente@jatechnology.com / cliente123');
    } catch (error) {
        console.error('Error al crear los datos de prueba:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

sembrar();
