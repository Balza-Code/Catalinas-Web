import { useEffect, useMemo, useState } from 'react';
import Modal from './Modal';
import { registerPayment } from '../services/orderService';
import { useModal } from '../context/ModalContext';

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-VE', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

const statusOptions = ['Pendiente', 'En preparación', 'Por Verificar', 'Entregado', 'Cancelado'];

const isImageUrl = (url) => {
  if (!url) return false;
  return /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(url) || url.includes('cloudinary');
};

const normalizePhone = (value) => {
  if (!value) return '';
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return digits.startsWith('58') ? `+${digits}` : digits.length >= 10 ? `+58${digits}` : `+${digits}`;
};

const getPhoneValue = (order) => {
  if (!order) return '';
  const candidates = [
    order?.user?.phone,
    order?.usuario?.phone,
    order?.clienteTelefono,
    order?.telefono,
    order?.phone,
  ];

  for (const candidate of candidates) {
    if (candidate) return normalizePhone(candidate);
  }

  return '';
};

export default function OrderDetailModal({
  open = false,
  order,
  onClose = () => {},
  onUpdateOrder,
  onDeleteOrder,
  onReceiptUploaded,
}) {
  const { showModal } = useModal();
  const [noteText, setNoteText] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [paymentCurrency, setPaymentCurrency] = useState('USD');
  const [exchangeRate, setExchangeRate] = useState('');
  const [paymentFile, setPaymentFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusValue, setStatusValue] = useState(order?.estado || 'Pendiente');

  useEffect(() => {
    if (!order) return;
    setNoteText(order.notas || '');
    const isExistingDigitalPayment = [
      'Transferencia/Pago Móvil',
      'Transferencia / Pago Móvil',
    ].includes(order.metodoPago);
    setPaymentMethod(isExistingDigitalPayment ? 'Transferencia/Pago Móvil' : 'Efectivo');
    setPaymentCurrency(
      order.metodoPago === 'Efectivo' && order.monedaPago === 'Bs' ? 'Bs' : 'USD',
    );
    setExchangeRate('');
    setPaymentFile(null);
    setConfirmCancel(false);
    setConfirmDelete(false);
    setStatusValue(order.estado || 'Pendiente');
  }, [order]);

  const whatsappLink = useMemo(() => {
    const phone = getPhoneValue(order);
    if (!phone) return '';
    return `https://wa.me/${phone.replace(/\+/g, '')}`;
  }, [order]);

  if (!open || !order) return null;

  const handleSaveNote = async () => {
    if (typeof onUpdateOrder !== 'function') return;
    setIsSaving(true);
    try {
      await onUpdateOrder(order._id, { notas: noteText });
      showModal({ title: 'Nota guardada', message: 'La nota del pedido se actualizó correctamente.' });
    } catch (error) {
      console.error('Error guardando nota:', error);
      showModal({ title: 'Error', message: 'No se pudo guardar la nota.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatusChange = async (newStatus) => {
    if (typeof onUpdateOrder !== 'function' || newStatus === statusValue) return;
    setIsSaving(true);
    try {
      await onUpdateOrder(order._id, { estado: newStatus });
      setStatusValue(newStatus);
      showModal({ title: 'Estado actualizado', message: `El pedido pasó a ${newStatus}.` });
    } catch (error) {
      console.error('Error actualizando estado:', error);
      showModal({ title: 'Error', message: 'No se pudo actualizar el estado.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkDelivered = async () => {
    if (typeof onUpdateOrder !== 'function') return;
    setIsSaving(true);
    try {
      await onUpdateOrder(order._id, { estado: 'Entregado' });
      setStatusValue('Entregado');
      showModal({ title: 'Pedido actualizado', message: 'El pedido fue marcado como entregado.' });
      onClose();
    } catch (error) {
      console.error('Error marcando entregado:', error);
      showModal({ title: 'Error', message: 'No se pudo actualizar el estado.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePaymentSubmit = async (event) => {
    event.preventDefault();
    if (typeof onUpdateOrder !== 'function' && typeof onReceiptUploaded !== 'function') return;

    const isDigital = paymentMethod !== 'Efectivo';
    if (isDigital && !paymentFile) {
      showModal({ title: 'Adjunte comprobante', message: 'Seleccione un comprobante antes de continuar.' });
      return;
    }
    if (paymentCurrency === 'Bs' && (!Number.isFinite(Number(exchangeRate)) || Number(exchangeRate) <= 0)) {
      showModal({ title: 'Tasa requerida', message: 'Ingresa una tasa de cambio válida para pagos en Bs.' });
      return;
    }

    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('metodoPago', paymentMethod);
      formData.append('monedaPago', paymentCurrency);
      if (paymentCurrency === 'Bs') formData.append('tasaCambioPago', exchangeRate);
      if (isDigital) formData.append('comprobante', paymentFile);

      const updatedOrder = await registerPayment(order._id, formData);
      if (typeof onReceiptUploaded === 'function') {
        onReceiptUploaded(updatedOrder);
      }
      showModal({ title: 'Pago registrado', message: 'El pedido quedó marcado como pagado.' });
      onClose();
    } catch (error) {
      console.error('Error procesando pago:', error);
      showModal({ title: 'Error', message: error.message || 'No se pudo procesar el pago.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelOrder = async () => {
    if (typeof onUpdateOrder !== 'function') return;
    setIsSaving(true);
    try {
      await onUpdateOrder(order._id, { estado: 'Cancelado' });
      showModal({ title: 'Pedido cancelado', message: 'El pedido quedó cancelado.' });
      onClose();
    } catch (error) {
      console.error('Error cancelando pedido:', error);
      showModal({ title: 'Error', message: 'No se pudo cancelar el pedido.' });
    } finally {
      setIsSaving(false);
      setConfirmCancel(false);
    }
  };

  const handleDeleteOrder = async () => {
    if (typeof onDeleteOrder !== 'function') return;
    setIsSaving(true);
    try {
      await onDeleteOrder(order._id);
      showModal({ title: 'Pedido eliminado', message: 'El pedido fue eliminado de la lista.' });
      onClose();
    } catch (error) {
      console.error('Error eliminando pedido:', error);
      showModal({ title: 'Error', message: 'No se pudo eliminar el pedido.' });
    } finally {
      setIsSaving(false);
      setConfirmDelete(false);
    }
  };

  const totalItems = Array.isArray(order.items) ? order.items.length : 0;
  const debt = Math.max(0, Number(order.total || 0) - Number(order.pagado || 0));

  return (
    <Modal open={open} title="Detalle del pedido" onClose={onClose}>
      <div className="space-y-5">
        <div className="rounded-2xl border border-surface-border bg-surface-bg p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-600">Cliente</p>
              <h3 className="mt-1 text-xl font-bold text-slate-900">{order.clienteNombre || 'Cliente'}</h3>
              <p className="mt-1 text-sm text-slate-600">{totalItems} producto{totalItems === 1 ? '' : 's'} · Estado: {order.estado || 'Pendiente'}</p>
            </div>
            <div className="rounded-2xl border border-surface-border bg-white px-3 py-2 text-right shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Total</p>
              <p className="text-lg font-black text-slate-900">{formatCurrency(order.total)}</p>
              <p className="text-xs text-status-danger">Deuda: {formatCurrency(debt)}</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-surface-border bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Método</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">{order.metodoPago || 'Pendiente'}</p>
            </div>
            <div className="rounded-2xl border border-surface-border bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Moneda</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">{order.monedaPago || 'N/A'}</p>
              {Number(order.montoRecibido) > 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  Recibido: {order.monedaPago === 'Bs' ? 'Bs ' : '$'}
                  {Number(order.montoRecibido).toFixed(2)}
                  {Number(order.tasaCambioPago) > 0 && ` · Tasa: ${Number(order.tasaCambioPago)}`}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-surface-border bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Fecha</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {new Date(order.createdAt).toLocaleDateString('es-VE', { dateStyle: 'medium' })}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {statusOptions.map((option) => {
              const isActive = statusValue === option;
              return (
                <button
                  key={option}
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleQuickStatusChange(option)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${isActive ? 'border-brand-500 bg-brand-500 text-white shadow-sm' : 'border-surface-border bg-white text-slate-600 hover:bg-surface-bg'}`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-surface-border bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold uppercase tracking-[0.25em] text-slate-600">Detalle de productos</h4>
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">Sin resumen</span>
          </div>
          <div className="mt-4 space-y-3">
            {Array.isArray(order.items) && order.items.length > 0 ? (
              order.items.map((item, index) => {
                const qty = Number(item.cantidad || 0);
                const unitPrice = Number(item.precio || 0);
                const subtotal = qty * unitPrice;
                const isIceCream = item.categoria === 'helados' || item.nombre?.toLowerCase().includes('helado') || item.presentacion;

                const displayTitle = item.presentacion
                  ? `${item.presentacion} - ${item.nombre}`
                  : item.nombre || 'Producto';

                return (
                  <div key={`${item.nombre}-${index}`} className="rounded-2xl border border-surface-border bg-surface-bg p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2">
                        <span className="text-base mt-0.5">{isIceCream ? '🍧' : '🥖'}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">{displayTitle}</p>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isIceCream ? 'bg-pink-100 text-pink-700' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {isIceCream ? 'Helado' : 'Catalina'}
                            </span>
                          </div>
                          {item.sabor && (
                            <p className="text-xs font-medium text-pink-700 mt-0.5">Sabor: {item.sabor}</p>
                          )}
                          <p className="text-xs text-slate-500">Cantidad: {qty} u.</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900">{formatCurrency(unitPrice)} c/u</p>
                        <p className="text-xs text-slate-500">Subtotal {formatCurrency(subtotal)}</p>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">Sin productos registrados.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-surface-border bg-white p-4 shadow-sm">
          <h4 className="text-sm font-bold uppercase tracking-[0.25em] text-slate-600">Gestión de pago</h4>
          {order.comprobanteUrl && (
            <div className="mt-4 rounded-2xl border border-surface-border bg-surface-bg p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">Comprobante adjunto</p>
                <a href={order.comprobanteUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                  Abrir
                </a>
              </div>
              {isImageUrl(order.comprobanteUrl) ? (
                <img
                  src={order.comprobanteUrl}
                  alt="Comprobante del pedido"
                  className="mt-3 max-h-64 w-full rounded-xl border border-surface-border bg-white object-contain"
                />
              ) : (
                <div className="mt-3 rounded-xl border border-dashed border-surface-border bg-white p-4 text-sm text-slate-600">
                  El comprobante está disponible para abrir en una nueva pestaña.
                </div>
              )}
            </div>
          )}
          {order.estado !== 'Pago Completado' && order.estado !== 'Cancelado' && (
          <form onSubmit={handlePaymentSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Método de pago</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-2xl border border-surface-border bg-surface-bg px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia/Pago Móvil">Transferencia / Pago Móvil</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Moneda recibida</label>
                <select
                  value={paymentCurrency}
                  onChange={(e) => setPaymentCurrency(e.target.value)}
                  className="w-full rounded-2xl border border-surface-border bg-surface-bg px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                >
                  <option value="USD">USD</option>
                  <option value="Bs">Bs</option>
                </select>
              </div>
            </div>

            {paymentCurrency === 'Bs' && (
              <div className="rounded-2xl border border-dashed border-surface-border bg-surface-bg p-3">
                <label className="mb-2 block text-sm font-semibold text-slate-700">Tasa de cambio (Bs por USD)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(e.target.value)}
                  className="mb-2 w-full rounded-2xl border border-surface-border bg-white px-3 py-2 text-sm"
                  placeholder="Ej. 40.00"
                />
                <p className="text-xs text-slate-600">
                  Monto a recibir: {Number(exchangeRate) > 0
                    ? `Bs ${(Number(order.total || 0) * Number(exchangeRate)).toFixed(2)}`
                    : 'Ingresa la tasa para calcular'}
                </p>
                <p className="mt-1 text-xs text-slate-500">El pago se contabilizará en USD y se conservarán el monto recibido y la tasa.</p>
              </div>
            )}

            {paymentMethod !== 'Efectivo' && (
              <div className="rounded-2xl border border-dashed border-surface-border bg-surface-bg p-3">
                <label className="mb-2 block text-sm font-semibold text-slate-700">Comprobante</label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setPaymentFile(e.target.files?.[0] || null)}
                  className="block w-full cursor-pointer rounded-2xl border border-surface-border bg-white px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-2xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:opacity-60"
              >
                {isSaving ? 'Procesando...' : 'Registrar pago'}
              </button>
              <button
                type="button"
                onClick={handleMarkDelivered}
                disabled={isSaving || order.estado === 'Entregado' || order.estado === 'Cancelado'}
                className="rounded-2xl border border-surface-border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-surface-bg disabled:opacity-60"
              >
                Marcar como entregado
              </button>
            </div>
          </form>
          )}
        </div>

        <div className="rounded-2xl border border-surface-border bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={whatsappLink || '#'}
              target="_blank"
              rel="noreferrer"
              className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${whatsappLink ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'cursor-not-allowed bg-slate-100 text-slate-400'}`}
            >
              Contactar por WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setConfirmCancel((value) => !value)}
              className="rounded-2xl border border-status-danger/20 bg-status-danger/10 px-4 py-2.5 text-sm font-semibold text-status-danger transition hover:bg-status-danger/20"
            >
              Cancelar pedido
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete((value) => !value)}
              className="rounded-2xl bg-status-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Eliminar pedido
            </button>
          </div>

          {confirmCancel && (
            <div className="mt-3 rounded-2xl border border-status-danger/20 bg-status-danger/10 p-3">
              <p className="text-sm font-semibold text-status-danger">¿Deseas cancelar este pedido?</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={handleCancelOrder} disabled={isSaving} className="rounded-2xl bg-status-danger px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Sí, cancelar</button>
                <button type="button" onClick={() => setConfirmCancel(false)} className="rounded-2xl border border-surface-border bg-white px-3 py-2 text-sm font-semibold text-slate-700">No</button>
              </div>
            </div>
          )}

          {confirmDelete && (
            <div className="mt-3 rounded-2xl border border-status-danger/20 bg-status-danger/10 p-3">
              <p className="text-sm font-semibold text-status-danger">¿Deseas eliminar este pedido definitivamente?</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={handleDeleteOrder} disabled={isSaving} className="rounded-2xl bg-status-danger px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Sí, eliminar</button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-2xl border border-surface-border bg-white px-3 py-2 text-sm font-semibold text-slate-700">No</button>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-surface-border bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold uppercase tracking-[0.25em] text-slate-600">Notas</h4>
            <span className="text-xs text-slate-500">Edición rápida</span>
          </div>
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={4}
            placeholder="Añade observaciones, instrucciones o detalles del pedido..."
            className="mt-3 w-full rounded-2xl border border-surface-border bg-surface-bg px-3 py-3 text-sm text-slate-800 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
          <button
            type="button"
            onClick={handleSaveNote}
            disabled={isSaving}
            className="mt-3 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
          >
            Guardar notas
          </button>
        </div>
      </div>
    </Modal>
  );
}
