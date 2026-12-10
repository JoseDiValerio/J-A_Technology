# J&A Technology

Tienda en linea de componentes para computadoras. Proyecto academico desarrollado con React, Node.js, Express y MongoDB/Mongoose siguiendo arquitectura MVC.

## Integrantes

- Adrian Paulino - Matricula 2025-1937
- Jose Di Valerio - Matricula 2025-1887

La distribucion de responsabilidades se puede ajustar de acuerdo con los aportes reales de cada integrante. Ambos deben realizar commits propios en el repositorio.

## Requisitos

- Node.js LTS y npm.
- MongoDB Community Server instalado y ejecutandose localmente.
- Git (recomendado).
- Visual Studio Code (recomendado).

## 1. Preparar MongoDB

Instala MongoDB Community Server y asegurate de que el servicio MongoDB este iniciado.

La aplicacion usa esta base de datos local:

`mongodb://127.0.0.1:27017/ja_technology`

No es necesario crear la base de datos manualmente. MongoDB la crea cuando se insertan los primeros documentos.

## 2. Configurar el backend

Abre una terminal en la carpeta `backend`:

```bash
cd backend
npm install
```

Copia `.env.example` y crea un archivo llamado `.env`. Completa sus valores. Ejemplo local:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/ja_technology
JWT_SECRET=escribe_una_clave_larga_y_privada
```

Carga los datos iniciales:

```bash
npm run seed
```

El seed elimina los datos anteriores de las colecciones usuarios, productos y pedidos y crea siete productos, un administrador y un cliente de prueba. Ejecutalo solo cuando quieras reiniciar los datos de demostracion.

Inicia el backend:

```bash
npm run dev
```

La API estara disponible en `http://localhost:5000`.

## 3. Configurar el frontend

Abre otra terminal en la carpeta `frontend`:

```bash
cd frontend
npm install
npm run dev
```

Vite mostrara una direccion local, normalmente `http://localhost:5173`.

## 4. Credenciales de prueba

Administrador:
- Correo: `admin@jatechnology.com`
- Contrasena: `admin123`

Cliente:
- Correo: `cliente@jatechnology.com`
- Contrasena: `cliente123`

Cambia estas credenciales antes de utilizar el sistema en un entorno real.

## 5. Endpoints principales

| Metodo | Ruta | Acceso |
|---|---|---|
| POST | `/auth/registro` | Publico |
| POST | `/auth/login` | Publico |
| GET | `/productos` | Publico |
| GET | `/productos/:id` | Publico |
| POST | `/productos` | Admin |
| PUT | `/productos/:id` | Admin |
| DELETE | `/productos/:id` | Admin |
| POST | `/pedidos` | Cliente autenticado |
| GET | `/pedidos/mis-pedidos` | Cliente autenticado |
| GET | `/pedidos` | Admin |
| PUT | `/pedidos/:id/estado` | Admin |

Para buscar productos se pueden usar los parametros `buscar` y `categoria`, por ejemplo:

`GET /productos?buscar=ryzen&categoria=Procesadores`

## 6. Funcionalidades incluidas

- Registro de clientes e inicio de sesion.
- Contrasenas protegidas con bcryptjs.
- Tokens JWT y middleware de roles.
- Catalogo con busqueda y filtro por categoria.
- Detalle de producto.
- Carrito persistente mediante localStorage.
- Creacion de pedidos con calculo del total en el backend.
- Descuento de stock y validacion de existencias.
- Historial privado de pedidos del cliente.
- Panel de administracion para productos y estados de pedidos.
- Seed repetible con productos e imagenes locales.

## 7. Estructura

```text
JA-Technology/
├── README.md
├── backend/
│   ├── app.js
│   ├── seed.js
│   ├── .env.example
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middlewares/
│   └── uploads/
└── frontend/
    ├── index.html
    └── src/
        ├── App.jsx
        ├── App.css
        ├── index.css
        ├── services/
        └── assets/
```

## 8. Orden para ejecutar

1. Iniciar MongoDB.
2. En `backend`: `npm install`.
3. Configurar `.env`.
4. En `backend`: `npm run seed`.
5. En `backend`: `npm run dev`.
6. En otra terminal, en `frontend`: `npm install`.
7. En `frontend`: `npm run dev`.
8. Abrir la URL local que indique Vite.
