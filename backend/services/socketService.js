import { Server } from 'socket.io';

let io = null;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected to WebSockets: ${socket.id}`);

    socket.on('joinRoom', (room) => {
      socket.join(room);
      console.log(`📡 Socket ${socket.id} joined room: ${room}`);
    });

    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    console.warn('⚠️ Socket.IO has not been initialized');
  }
  return io;
};

export const emitNewOrder = (order) => {
  if (io) {
    io.emit('order:created', {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: 'ORDER_CREATED',
      title: '📦 ¡Nuevo Pedido Recibido!',
      message: `Pedido de ${order.clienteNombre || order.user?.nombre || 'Cliente'} por $${Number(order.total || 0).toFixed(2)}`,
      order,
      timestamp: new Date().toISOString(),
    });
  }
};

export const emitReceiptUploaded = (order) => {
  if (io) {
    io.emit('receipt:uploaded', {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: 'RECEIPT_UPLOADED',
      title: '💳 Comprobante Adjuntado',
      message: `El cliente ${order.clienteNombre || order.user?.nombre || 'Cliente'} subió un comprobante de pago.`,
      order,
      timestamp: new Date().toISOString(),
    });
  }
};

export const emitOrderStatusChanged = (order) => {
  if (io) {
    io.emit('order:updated', {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: 'ORDER_UPDATED',
      title: '🔄 Estado de Pedido Actualizado',
      message: `El pedido pasó a estado: ${order.estado}`,
      order,
      timestamp: new Date().toISOString(),
    });
  }
};

export const emitOrderDeleted = (order) => {
  if (io) {
    io.emit('order:deleted', {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: 'ORDER_DELETED',
      title: 'Pedido eliminado',
      message: `Se eliminó el pedido de ${order?.clienteNombre || order?.user?.nombre || 'Cliente'}.`,
      order,
      timestamp: new Date().toISOString(),
    });
  }
};
