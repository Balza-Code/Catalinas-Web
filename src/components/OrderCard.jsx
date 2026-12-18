import { useEffect, useState, useContext } from "react";
import UploadReceiptForm from "./UploadReceiptForm";
import { AuthContext } from "../context/AuthContext";
import Dots from "../Icons/dots.svg";
import { useModal } from "../context/ModalContext";
import OrderDetailModal from "./OrderDetailModal";

export const OrderCard = ({
  order,
  onUpdateOrder,
  onReceiptUploaded,
  onDeleteOrder,
}) => {
  const [comprobanteUrl, setComprobanteUrl] = useState(order.comprobanteUrl);
  const [nota, setNota] = useState(order.notas || "");
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === "admin";
  const { showModal } = useModal();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleReceiptUploaded = (updateOrder) => {
    setComprobanteUrl(updateOrder.comprobanteUrl);
    // Propaga el cambio hacia el padre si fue provisto (para actualizar la lista global)
    if (typeof onReceiptUploaded === "function") {
      onReceiptUploaded(updateOrder);
    }
  };

  const handleSavedNote = () => {
    if (typeof onUpdateOrder === "function") {
      onUpdateOrder(order._id, { notas: nota });
      showModal({ title: "Nota", message: "Nota Guardada" });
    } else {
      // safety: should not happen because edit UI is admin-only
      showModal({
        title: "No autorizado",
        message: "No autorizado para guardar la nota",
      });
    }
  };

  const handleCancelOrder = () => {
    if (typeof onUpdateOrder === "function") {
      onUpdateOrder(order._id, { estado: "Cancelado" });
    }
  };

  // Llama al 'gerente' para cambiar el estado
  const [selectedStatus, setSelectedStatus] = useState(order.estado);

  useEffect(() => {
    setSelectedStatus(order.estado);
  }, [order.estado]);

  const handleUpdateStatus = (newStatus) => {
    setSelectedStatus(newStatus);
    onUpdateOrder(order._id, { estado: newStatus });
  };

  return (
    <>
      <tr className="bg-gray-50 odd:bg-gray-50 even:bg-gray-100">
        <td className="px-8 py-4 font-inter text-[14px] text-pretty font-semibold text-gray-900">
          {order.clienteNombre}
        </td>
        <td className="px-8 py-4 b2 text-gray-500">
          {order.items.map((item, i) => {
            const isIceCream = item.categoria === 'helados' || item.nombre?.toLowerCase().includes('helado') || item.presentacion;
            const title = item.presentacion ? `${item.presentacion} - ${item.nombre}` : item.nombre;
            return (
              <div key={i} className="flex items-center gap-1.5 my-0.5">
                <span className="text-xs">{isIceCream ? '🍧' : '🥖'}</span>
                <span className="font-semibold text-slate-800">{item.cantidad}x {title}</span>
              </div>
            );
          })}
        </td>
        <td className="px-8 py-4 font-inter text-[14px] text-pretty font-semibold text-gray-900">
          ${order.total.toFixed(2)}
        </td>
        <td className="px-8 py-4 b2  text-gray-500">
          {new Date(order.createdAt).toLocaleDateString("es-VE", {
            timeZone: "America/Caracas",
          })}
        </td>
        <td className="px-8 py-4">
          <span
            className={`px-2 py-1 rounded  text-xs ${
              order.estado === "Entregado"
                ? "bg-blue-200 b2 py-2 px-4 rounded-4xl text-blue-700"
                : order.estado === "Pago Completado"
                  ? "bg-green-200 b2 py-2 px-4 rounded-4xl text-green-500"
                  : order.estado === "Cancelado"
                    ? "bg-red-200 b2 py-2 px-4 rounded-4xl text-red-700"
                    : "bg-yellow-200 b2 py-2 px-4 rounded-4xl text-yellow-700"
            }`}
          >
            {order.estado}
          </span>
        </td>
        <td className="px-8 py-4 text-center">
          <button
            onClick={() => setIsModalOpen(true)}
            className="text-gray-500 hover:text-gray-700"
          >
            <img
              src={Dots}
              alt="tres puntos"
              className="cursor-pointer w-8 h-8"
            />
          </button>

          <OrderDetailModal
            open={isModalOpen}
            order={order}
            onClose={() => setIsModalOpen(false)}
            onUpdateOrder={onUpdateOrder}
            onDeleteOrder={onDeleteOrder}
            onReceiptUploaded={handleReceiptUploaded}
          />
        </td>
      </tr>
    </>
  );
};
