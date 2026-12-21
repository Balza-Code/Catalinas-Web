import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const NotificationContext = createContext();

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Web Audio API chime sound generator for subtle audio alerts
const playChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // First tone (E5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    gain1.gain.setValueAtTime(0.15, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start();
    osc1.stop(ctx.currentTime + 0.5);

    // Second tone (B5)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(987.77, ctx.currentTime + 0.15);
    gain2.gain.setValueAtTime(0.2, ctx.currentTime + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.15);
    osc2.stop(ctx.currentTime + 0.7);
  } catch (e) {
    console.warn('Audio alert not supported or blocked by browser policy:', e);
  }
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('catalinas_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [toast, setToast] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // Persistir en localStorage
  useEffect(() => {
    try {
      localStorage.setItem('catalinas_notifications', JSON.stringify(notifications.slice(0, 50)));
    } catch (e) {
      console.warn('Could not save notifications to localStorage', e);
    }
  }, [notifications]);

  const addNotification = useCallback((newNotif) => {
    const notificationItem = {
      id: newNotif.id || `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type: newNotif.type || 'INFO',
      title: newNotif.title || 'Nueva Notificación',
      message: newNotif.message || '',
      read: false,
      timestamp: newNotif.timestamp || new Date().toISOString(),
      order: newNotif.order || null,
    };

    setNotifications((prev) => [notificationItem, ...prev]);
    setToast(notificationItem);
    playChime();

    // Auto ocultar el Toast después de 5 segundos
    setTimeout(() => {
      setToast((current) => (current?.id === notificationItem.id ? null : current));
    }, 5000);
  }, []);

  useEffect(() => {
    // Determinar la URL del backend según el entorno
    const socketUrl = API_URL.replace(/\/api\/?$/, '');
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      console.log('⚡ Conectado al servidor de notificaciones WebSockets');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ Desconectado de WebSockets');
      setIsConnected(false);
    });

    // Escuchar eventos de backend y refrescar la lista solo cuando cambia un pedido
    const handleOrderEvent = (data) => {
      addNotification(data);
      window.dispatchEvent(new CustomEvent('orders:changed'));
    };

    socket.on('order:created', handleOrderEvent);
    socket.on('receipt:uploaded', handleOrderEvent);
    socket.on('order:updated', handleOrderEvent);
    socket.on('order:deleted', handleOrderEvent);

    return () => {
      socket.off('order:created', handleOrderEvent);
      socket.off('receipt:uploaded', handleOrderEvent);
      socket.off('order:updated', handleOrderEvent);
      socket.off('order:deleted', handleOrderEvent);
      socket.disconnect();
    };
  }, [addNotification]);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markAsRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isConnected,
        toast,
        setToast,
        markAllAsRead,
        markAsRead,
        clearNotifications,
        addNotification,
      }}
    >
      {children}
      
      {/* Toast Flotante Global de Notificación en Tiempo Real */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[9999] max-w-sm w-full animate-bounce-short">
          <div className="rounded-card border border-brand-300 bg-slate-900/95 text-white p-4 shadow-2xl backdrop-blur-md flex items-start justify-between gap-3">
            <div className="flex gap-3">
              <span className="text-2xl mt-0.5">
                {toast.type === 'ORDER_CREATED' ? '📦' : toast.type === 'RECEIPT_UPLOADED' ? '💳' : '🔄'}
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-400">{toast.title}</p>
                <p className="text-sm font-semibold text-white mt-0.5">{toast.message}</p>
                <p className="text-[10px] text-slate-400 mt-1">
                  {new Date(toast.timestamp).toLocaleTimeString('es-VE', { timeStyle: 'short' })}
                </p>
              </div>
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white font-bold text-base transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications debe usarse dentro de un NotificationProvider');
  }
  return context;
};
