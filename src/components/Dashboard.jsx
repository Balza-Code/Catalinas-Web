import React, { useMemo, useState } from 'react';
import { useCatalinas } from '../hooks/useCatalinas';
import { useModal } from '../context/ModalContext';
import { deleteOrder, updateOrder } from '../services/orderService';
import OrderDetailModal from './OrderDetailModal';
import ExpenseForm from './ExpenseForm';
import VentaDetalForm from './VentaDetalForm';
import BakingAssistant from './BakingAssistant';

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-VE', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatRelativeTime = (value) => {
  if (!value) return 'Reciente';
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.max(1, Math.floor(diff / 60000));
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} d`;
};

const getStatusClasses = (status) => {
  switch (status) {
    case 'Pago Completado':
    case 'Entregado':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Cancelado':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Procesando':
      return 'bg-brand-50 text-brand-700 border-brand-200';
    case 'Pendiente':
    case 'Por Verificar':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

function MetricCard({ title, value, subtitle, accentClass, badge }) {
  return (
    <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">{title}</p>
          <p className={`mt-2 text-2xl font-black ${accentClass}`}>{value}</p>
        </div>
        {badge && <span className="rounded-full bg-surface-bg px-2.5 py-1 text-[10px] font-semibold text-slate-600">{badge}</span>}
      </div>
      <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}

function UrgentOrderRow({ order, onOpenDetail }) {
  const debt = Math.max(0, Number(order.total || 0) - Number(order.pagado || 0));
  const itemsCount = Array.isArray(order.items) ? order.items.length : 0;
  return (
    <button
      type="button"
      onClick={() => onOpenDetail(order)}
      className="w-full rounded-card border border-surface-border bg-surface-bg p-3 text-left transition hover:border-brand-300 hover:bg-white"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-slate-800">{order.clienteNombre || order.cliente || 'Cliente sin nombre'}</p>
            {order.urgente && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">Urgente</span>}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getStatusClasses(order.estado)}`}>
              {order.estado || 'Pendiente'}
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {itemsCount} prod.
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500">
              {formatRelativeTime(order.createdAt || order.fecha)}
            </span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-black text-slate-800">{formatCurrency(order.total)}</p>
          <p className="text-xs font-semibold text-status-danger">Deuda {formatCurrency(debt)}</p>
        </div>
      </div>
    </button>
  );
}

function UrgentActionsList({ orders, query, setQuery, statusFilter, setStatusFilter, onOpenDetail }) {
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesQuery = `${order.clienteNombre || ''} ${order.cliente || ''} ${order.estado || ''}`
        .toLowerCase()
        .includes(query.toLowerCase());
      const matchesStatus = statusFilter === 'all' || order.estado === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [orders, query, statusFilter]);

  return (
    <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Próximas Acciones</h3>
          <p className="text-sm text-slate-500">Pedidos urgentes y estados que requieren seguimiento.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar cliente"
            className="rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
          >
            <option value="all">Todos</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Procesando">Procesando</option>
            <option value="Por Verificar">Por Verificar</option>
            <option value="Pago Completado">Pago Completado</option>
            <option value="Entregado">Entregado</option>
          </select>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {filteredOrders.length === 0 ? (
          <div className="rounded-card border border-dashed border-surface-border bg-surface-bg p-6 text-center text-sm text-slate-500">
            No hay pedidos que coincidan con el filtro actual.
          </div>
        ) : (
          filteredOrders.map((order) => (
            <UrgentOrderRow key={order._id || order.id} order={order} onOpenDetail={onOpenDetail} />
          ))
        )}
      </div>
    </div>
  );
}

function QuickActionsPanel({ onOpenExpense, onOpenPos }) {
  return (
    <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm">
      <h3 className="text-base font-bold text-slate-800">Acciones rápidas</h3>
      <p className="mt-1 text-sm text-slate-500">Abre los flujos más comunes sin perder tiempo.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        <button
          type="button"
          onClick={onOpenExpense}
          className="rounded-button bg-brand-500 px-3 py-3 text-left text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          + Reg. Gasto
        </button>
        <button
          type="button"
          onClick={onOpenPos}
          className="rounded-button bg-slate-900 px-3 py-3 text-left text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          + Venta POS
        </button>
      </div>
    </div>
  );
}

function CriticalDebtorsList({ orders, onOpenDetail }) {
  const criticalDebtors = useMemo(() => {
    return orders
      .filter((order) => order.estado !== 'Cancelado' && order.estado !== 'Pago Completado' && order.estado !== 'Entregado')
      .map((order) => ({ ...order, debt: Math.max(0, Number(order.total || 0) - Number(order.pagado || 0)) }))
      .sort((a, b) => b.debt - a.debt)
      .slice(0, 3);
  }, [orders]);

  return (
    <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm">
      <h3 className="text-base font-bold text-slate-800">Deudores críticos</h3>
      <p className="mt-1 text-sm text-slate-500">Los saldos pendientes más altos del día.</p>
      <div className="mt-4 space-y-2">
        {criticalDebtors.length === 0 ? (
          <div className="rounded-card border border-dashed border-surface-border bg-surface-bg p-4 text-sm text-slate-500">
            No hay deudas críticas en este momento.
          </div>
        ) : (
          criticalDebtors.map((order) => (
            <button
              key={order._id || order.id}
              type="button"
              onClick={() => onOpenDetail(order)}
              className="flex w-full items-center justify-between rounded-card border border-surface-border bg-surface-bg px-3 py-3 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-slate-800">{order.clienteNombre || order.cliente || 'Cliente'}</p>
                <p className="text-xs text-slate-500">{order.estado || 'Pendiente'}</p>
              </div>
              <span className="text-sm font-black text-status-danger">{formatCurrency(order.debt)}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

const Dashboard = ({ orders = [], setOrders = () => {} }) => {
  const { showModal } = useModal();
  const { catalinas = [] } = useCatalinas();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const stats = useMemo(() => {
    const revenueStatuses = ['Entregado', 'Pago Completado'];
    const deliveredOrders = orders.filter((order) => revenueStatuses.includes(order.estado));

    const totalRevenue = orders.reduce((sum, order) => {
      if (order.estado === 'Pago Completado') {
        return sum + (Number(order.total) || 0);
      }
      if (order.estado !== 'Cancelado') {
        return sum + (Number(order.pagado) || 0);
      }
      return sum;
    }, 0);

    const totalSales = deliveredOrders.length;
    const totalCuentasPorCobrar = orders.reduce((sum, order) => {
      if (order.estado === 'Cancelado' || order.estado === 'Pago Completado' || order.estado === 'Entregado') return sum;
      const deudaDelPedido = Number(order.total) - Number(order.pagado || 0);
      return sum + deudaDelPedido;
    }, 0);

    const productionInProgress = orders.filter(
      (order) => (order.tipoVenta || '').toLowerCase().includes('produ') && order.estado === 'Procesando',
    ).length;

    const now = new Date();
    const isSameDay = (value) => {
      if (!value) return false;
      const date = new Date(value);
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
    };

    const ordersToday = orders.filter((order) => isSameDay(order.fechaEntrega || order.deliveryDate || order.createdAt)).length;
    const salesToday = orders.filter(
      (order) => ['Entregado', 'Pago Completado'].includes(order.estado) && isSameDay(order.updatedAt || order.createdAt),
    ).reduce((sum, order) => sum + Number(order.total || 0), 0);

    return {
      totalRevenue,
      totalSales,
      totalCuentasPorCobrar,
      productionInProgress,
      ordersToday,
      salesToday,
    };
  }, [orders]);

  const urgentOrders = useMemo(() => {
    return orders
      .filter((order) => order.estado !== 'Cancelado')
      .map((order) => ({
        ...order,
        deuda: Math.max(0, Number(order.total || 0) - Number(order.pagado || 0)),
        date: new Date(order.createdAt || order.fecha || Date.now()),
      }))
      .sort((a, b) => {
        if (a.urgente && !b.urgente) return -1;
        if (!a.urgente && b.urgente) return 1;
        const aNeedsAttention = a.estado === 'Pendiente' || a.estado === 'Procesando' || a.estado === 'Por Verificar';
        const bNeedsAttention = b.estado === 'Pendiente' || b.estado === 'Procesando' || b.estado === 'Por Verificar';
        if (aNeedsAttention && !bNeedsAttention) return -1;
        if (!aNeedsAttention && bNeedsAttention) return 1;
        if (b.deuda !== a.deuda) return b.deuda - a.deuda;
        return b.date - a.date;
      });
  }, [orders]);

  const openOrderDetail = (order) => {
    setSelectedOrder(order);
    setIsDetailOpen(true);
  };

  const closeOrderDetail = () => {
    setSelectedOrder(null);
    setIsDetailOpen(false);
  };

  const handleUpdateOrder = async (id, patch) => {
    const updatedOrder = await updateOrder(id, patch);
    setOrders((prev) => prev.map((order) => (String(order._id) === String(id) ? { ...order, ...updatedOrder } : order)));
    return updatedOrder;
  };

  const handleDeleteOrder = async (id) => {
    await deleteOrder(id);
    setOrders((prev) => prev.filter((order) => String(order._id) !== String(id)));
  };

  const handleReceiptUploaded = (updatedOrder) => {
    setOrders((prev) => prev.map((order) => (String(order._id) === String(updatedOrder._id) ? updatedOrder : order)));
  };

  const handleOpenExpense = () => {
    showModal({
      title: 'Registrar gasto',
      children: <ExpenseForm onExpenseCreated={() => showModal({ title: 'Gasto guardado', message: 'El gasto se registró correctamente.' })} />,
    });
  };

  const handleOpenPos = () => {
    showModal({
      title: 'Venta POS',
      children: (
        <VentaDetalForm
          catalinas={catalinas}
          onOrderPlaced={(newOrder) => {
            setOrders((prev) => [newOrder, ...prev]);
            showModal({ title: 'Venta registrada', message: 'La venta se añadió al tablero.' });
          }}
        />
      ),
    });
  };

  return (
    <div className="flex w-full flex-col gap-6 bg-surface-bg">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          title="Pedidos del Día"
          value={stats.ordersToday}
          subtitle="Pendientes y listos hoy"
          accentClass="text-brand-600"
          badge="Hoy"
        />
        <MetricCard
          title="Por Cobrar"
          value={formatCurrency(stats.totalCuentasPorCobrar)}
          subtitle="Saldo pendiente en USD"
          accentClass="text-status-danger"
          badge="USD"
        />
        <MetricCard
          title="Horno / Producción"
          value={stats.productionInProgress}
          subtitle="Tandas activas o en proceso"
          accentClass="text-brand-600"
          badge="Activo"
        />
        <MetricCard
          title="Ventas de Hoy"
          value={formatCurrency(stats.salesToday)}
          subtitle="Total facturado en el día"
          accentClass="text-status-success"
          badge="Facturado"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <UrgentActionsList
            orders={urgentOrders}
            query={query}
            setQuery={setQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            onOpenDetail={openOrderDetail}
          />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-6">
          <QuickActionsPanel onOpenExpense={handleOpenExpense} onOpenPos={handleOpenPos} />
          <div className="rounded-card border border-surface-border bg-surface-card p-2 shadow-sm">
            <BakingAssistant activeBatch={null} onRegisterInventory={() => {}} />
          </div>
          <CriticalDebtorsList orders={orders} onOpenDetail={openOrderDetail} />
        </div>
      </div>

      <OrderDetailModal
        open={isDetailOpen}
        order={selectedOrder}
        onClose={closeOrderDetail}
        onUpdateOrder={handleUpdateOrder}
        onDeleteOrder={handleDeleteOrder}
        onReceiptUploaded={handleReceiptUploaded}
      />
    </div>
  );
};

export default Dashboard;
