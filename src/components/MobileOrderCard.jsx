import { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import Dots from "../Icons/dots.svg";
import { useModal } from "../context/ModalContext";
import OrderDetailModal from "./OrderDetailModal";
// Importa tus iconos (Eye, Dots) y tu componente Modal/UploadForm aquí

export const MobileOrderCard = ({
  order,
  onUpdateOrder,
  onReceiptUploaded,
  onDeleteOrder,
}) => {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === "admin";
  const [nota, setNota] = useState(order.notas || "");
  const [comprobanteUrl, setComprobanteUrl] = useState(order.comprobanteUrl);
  const { showModal } = useModal();
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Reutilizamos tu lógica de colores para el estado
  const getStatusColor = (estado) => {
    switch (estado) {
      case "Entregado":
        return "bg-blue-100 text-blue-700";
      case "Pago Completado":
        return "bg-green-100 text-green-700";
      case "Cancelado":
        return "bg-red-100 text-red-700";
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  };

  const handleSavedNote = () => {
    if (typeof onUpdateOrder === "function") {
      onUpdateOrder(order._id, { notas: nota });
      showModal({ title: 'Nota', message: 'Nota Guardada' });
    } else {
      // safety: should not happen because edit UI is admin-only
      showModal({ title: 'No autorizado', message: 'No autorizado para guardar la nota' });
    }
  };

   const handleUpdateStatus = (newStatus) => {
    onUpdateOrder(order._id, { estado: newStatus });
  };

  const handleCancelOrder = () => {
    if (typeof onUpdateOrder === "function") {
      onUpdateOrder(order._id, { estado: "Cancelado" });
    }
  };

  const handleReceiptUploaded = (updateOrder) => {
    setComprobanteUrl(updateOrder.comprobanteUrl);
    // Propaga el cambio hacia el padre si fue provisto (para actualizar la lista global)
    if (typeof onReceiptUploaded === "function") {
      onReceiptUploaded(updateOrder);
    }
  };

  const isActionable = ["Pendiente", "Por Verificar", "En preparación"].includes(order.estado);
  const isCompleted = order.estado === "Pago Completado" || order.estado === "Entregado";
  const isCancelled = order.estado === "Cancelado";

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsDetailModalOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setIsDetailModalOpen(true);
          }
        }}
        className="bg-surface-card p-6 rounded-card shadow-sm border border-surface-border hover:shadow-md transition-shadow cursor-pointer"
      >
        <div className="flex flex-col gap-3 mb-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Pedido</p>
              <p className="mt-1 text-2xl font-black text-slate-800 tracking-tight">{order.items.length} producto{order.items.length === 1 ? '' : 's'}</p>
            </div>
            <span className={`rounded-button border px-3 py-1 text-xs font-bold ${getStatusColor(order.estado)}`}>
              {order.estado === "Pago Completado" ? "Pagado" : order.estado}
            </span>
          </div>
        </div>

        {/* --- PRODUCTOS --- */}
        <div className="mb-5 bg-surface-bg p-4 rounded-button border border-surface-border">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">Detalle de Productos</p>
          {order.items.map((item, i) => {
            const isIceCream = item.categoria === 'helados' || item.nombre?.toLowerCase().includes('helado') || item.presentacion;
            const title = item.presentacion ? `${item.presentacion} - ${item.nombre}` : item.nombre;
            return (
              <div key={i} className="flex justify-between items-center text-slate-700 text-sm font-semibold mb-1 border-b border-surface-border/50 last:border-0 pb-1 last:pb-0">
                <span className="flex items-center gap-1.5">
                  <span className="text-xs">{isIceCream ? '🍧' : '🥖'}</span>
                  <span>{item.cantidad}x {title}</span>
                </span>
                {item.precio && (
                  <span className="text-xs text-slate-500 font-bold">${Number(item.precio * item.cantidad).toFixed(2)}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* --- METADATA DE PAGO --- */}
        {order.metodoPago && order.metodoPago !== 'N/A' && order.metodoPago !== 'Pedido Online' && (
          <div className="mb-5 flex items-center gap-2">
            <span className="px-2 py-1 text-[10px] font-bold rounded-button bg-surface-bg border border-surface-border text-slate-600 uppercase tracking-wider">
               {order.metodoPago === 'Efectivo' ? `💵 Efectivo (${order.monedaPago})` : `🏦 ${order.metodoPago}`}
            </span>
          </div>
        )}

        {/* --- TOTAL Y FECHA (Grid de 2 columnas) --- */}
        <div className="grid grid-cols-2 gap-4 mb-5">
          <div className="bg-surface-bg p-3 rounded-button border border-surface-border text-center">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Total</p>
            <p className="text-xl font-black text-slate-800">${Number(order.total || 0).toFixed(2)}</p>
          </div>
          <div className="bg-surface-bg p-3 rounded-button border border-surface-border text-center">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Fecha</p>
            <p className="text-sm font-bold text-slate-700 mt-1">
              {new Date(order.createdAt).toLocaleDateString("es-VE", {
                year: "2-digit",
                month: "2-digit",
                day: "2-digit",
              })}
            </p>
          </div>
        </div>

        {/* --- FOOTER: CTA PRINCIPAL --- */}
        <div className="border-t border-surface-border pt-5">
          <p className="text-xs font-semibold text-slate-500 mb-4 text-center">
            Tu pedido será enviado directamente al teléfono de Ildefonso.
          </p>
          {isActionable ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIsDetailModalOpen(true);
              }}
              className="w-full rounded-button bg-brand-500 px-5 py-4 text-lg font-black text-white shadow-md transition hover:bg-brand-600"
            >
              💳 Realizar Pago
            </button>
          ) : isCompleted ? (
            order.comprobanteUrl ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setIsDetailModalOpen(true);
                }}
                className="w-full rounded-button border border-surface-border bg-surface-bg px-5 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-surface-border hover:text-slate-900"
              >
                Ver Recibo
              </button>
            ) : null
          ) : isCancelled ? (
            <div className="rounded-button border border-status-danger/20 bg-status-danger/10 px-5 py-3 text-center text-sm font-bold text-status-danger">
              Pedido Cancelado
            </div>
          ) : null}
        </div>
      </div>
      <OrderDetailModal
        open={isDetailModalOpen}
        order={order}
        onClose={() => setIsDetailModalOpen(false)}
        onUpdateOrder={onUpdateOrder}
        onDeleteOrder={onDeleteOrder}
        onReceiptUploaded={handleReceiptUploaded}
      />
    </>
  );
};
