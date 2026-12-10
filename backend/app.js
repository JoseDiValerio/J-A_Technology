require('dotenv').config();

const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/database');

const authRoutes = require('./routes/authRoutes');
const productoRoutes = require('./routes/productoRoutes');
const pedidoRoutes = require('./routes/pedidoRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

app.get('/', (req, res) => {
    res.json({ mensaje: 'Bienvenido a J&A Technology API' });
});

app.use('/auth', authRoutes);
app.use('/productos', productoRoutes);
app.use('/pedidos', pedidoRoutes);

const PORT = process.env.PORT || 5000;

const iniciarServidor = async () => {
    await conectarDB();

    app.listen(PORT, () => {
        console.log(`J&A Technology API disponible en http://localhost:${PORT}`);
    });
};

iniciarServidor();
