/* eslint-disable no-undef */
/* eslint-env node */
// 1. Importar Express para poder usarlo
import cors from "cors";
import express from 'express';
import mongoose from 'mongoose';
import authRoutes from "../backend/routers/authRoutes.js";
import catalinaRoutes from './routers/catalinaRoutes.js';
import router from "./routers/orderRoutes.js";
import adminRoutes from './routers/adminRoutes.js';
import expenseRoutes from './routers/expenseRoutes.js';
import productionRoutes from './routers/productionRoutes.js';
import botRoutes from './routers/botRoutes.js';


import { createServer } from 'http';
import { initSocket } from './services/socketService.js';

// 2. Crear una instancia de la aplicación express e HTTP Server para WebSockets
const app = express();
const httpServer = createServer(app);

// Inicializar Socket.IO
initSocket(httpServer);

app.use(cors()); // <-- Usar Cors (¡Ponerlo antes de las rutas!)

// 3. Definir un puerto para que el servidor escuche
const PORT = process.env.PORT || 4000;

// ---Nuevos Cambios---
// 1. Middleware para que express entienda JSON
app.use(express.json({limit: '10mb'}));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// 2. Importar las rutas
app.use('/api/catalinas', catalinaRoutes);
app.use('/api/orders', router);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/bot', botRoutes);

if (typeof process === 'undefined') {
  console.error('La variable global `process` no está definida. Asegúrate de ejecutar este archivo con Node.js (ej: node backend/index.js), no en el navegador.');
}

if (!process.env.MONGO_URI) {
  console.warn('ADVERTENCIA: `MONGO_URI` no está definida en el archivo .env. La conexión a MongoDB fallará si no la defines.');
}

// ---Nuevo Código de conexión---
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => {
      console.log('Conectado a MongoDB Atlas');
      httpServer.listen(PORT, () => {
        console.log(`Servidor corriendo en el puerto ${PORT} con WebSockets (Socket.IO) habilitados 🚀`);
      });
    })
    .catch((error) => {
      console.error('Error de conexion a MongoDB: ', error.message);
      process.exit(1);
    });
} else {
  console.warn('ADVERTENCIA: `MONGO_URI` no está definida. Iniciando servidor sin conexión a MongoDB.');
  httpServer.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT} con WebSockets (Socket.IO) habilitados 🚀`);
  });
}

// 4. Crear una ruta de pureba para ver si el servidor responde
// Cuando aluien visite la raiz de tu backend (http://localhost:4000/),
// recivirá un mensaje JSON.
app.get('/', (req, res) => {
    res.json({mensaje: 'Mi servidor de catalinas responde'});
});

// Nota: no llamamos a `app.listen` aquí porque ya iniciamos el servidor
// dentro del `.then()` después de conectar a la base de datos. Esto evita
// intentar iniciar el servidor dos veces (y errores EADDRINUSE).