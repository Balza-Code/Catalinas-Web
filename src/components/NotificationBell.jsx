import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';

export default function NotificationBell() {
  const {
    notifications,
    unreadCount,
    isConnected,
    markAllAsRead,
    markAsRead,
    clearNotifications,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
    if (!isOpen && unreadCount > 0) {
      markAllAsRead();
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Botón Campanita */}
      <button
        type="button"
        onClick={handleToggle}
        className="relative rounded-button p-2 text-slate-600 hover:bg-surface-bg hover:text-slate-900 transition-colors focus:outline-none"
        title="Notificaciones en tiempo real"
      >
        <span className="text-xl">🔔</span>

        {/* Indicador de Conexión en vivo */}
        <span
          className={`absolute bottom-1 right-1 h-2 w-2 rounded-full border border-white ${
            isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
          }`}
          title={isConnected ? 'Conectado a servidor en tiempo real' : 'Reconectando...'}
        />

        {/* Contador de no leídas */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm animate-bounce-short">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Menú Desplegable */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-card border border-surface-border bg-white shadow-2xl z-[9990] overflow-hidden animate-fadeIn">
          {/* Encabezado del Dropdown */}
          <div className="flex items-center justify-between border-b border-surface-border bg-surface-card px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Notificaciones</h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  isConnected ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                {isConnected ? 'En vivo' : 'Offline'}
              </span>
            </div>

            <div className="flex gap-2 text-xs font-medium">
              {notifications.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="text-brand-600 hover:text-brand-700 font-semibold"
                  >
                    Leídas
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={clearNotifications}
                    className="text-slate-400 hover:text-red-600"
                  >
                    Borrar
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Lista de Notificaciones */}
          <div className="max-h-80 overflow-y-auto divide-y divide-surface-border">
            {notifications.length > 0 ? (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`p-3.5 transition-colors cursor-pointer flex gap-3 items-start ${
                    notif.read ? 'bg-white opacity-80' : 'bg-brand-50/40 hover:bg-brand-50/70 font-medium'
                  }`}
                >
                  <span className="text-xl mt-0.5">
                    {notif.type === 'ORDER_CREATED'
                      ? '📦'
                      : notif.type === 'RECEIPT_UPLOADED'
                      ? '💳'
                      : '🔄'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-900 truncate">{notif.title}</p>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap ml-2">
                        {new Date(notif.timestamp).toLocaleTimeString('es-VE', { timeStyle: 'short' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-snug line-clamp-2">{notif.message}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-slate-400">
                <span className="text-3xl block mb-2">🔕</span>
                <p className="text-xs font-semibold">Sin notificaciones recientes</p>
                <p className="text-[11px] mt-1">Los eventos en tiempo real aparecerán aquí automáticamente.</p>
              </div>
            )}
          </div>

          {/* Pie del Dropdown */}
          <div className="border-t border-surface-border bg-surface-card p-2 text-center">
            <span className="text-[11px] text-slate-500 font-medium">
              Catalina's Web Realtime Engine ⚡
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
