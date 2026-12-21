import React, { useState } from "react";
import Modal from "../components/Modal";
import { useCatalinas } from "../hooks/useCatalinas";
import { useAdmin } from "../hooks/useAdmin";
import { createOrder } from "../services/orderService";
import { createAdminCliente } from "../services/adminService";
import { useModal } from "../context/ModalContext";
import IceCreamOptionModal from "../components/IceCreamOptionModal";

export default function POS() {
  const token = localStorage.getItem("token");
  const { catalinas, loading } = useCatalinas();
  const { clientes, loading: adminLoading, error: adminError, refreshClientes } = useAdmin(token);
  const { showModal } = useModal();

  const [cart, setCart] = useState([]);
  const [metodoPago, setMetodoPago] = useState("Efectivo");
  const [moneda, setMoneda] = useState("USD");
  const [tasaCambio, setTasaCambio] = useState("");
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("todos");
  const [selectedIceCream, setSelectedIceCream] = useState(null);

  const [clienteSearch, setClienteSearch] = useState("");
  const [clienteDropdownOpen, setClienteDropdownOpen] = useState(false);
  const [selectedClienteId, setSelectedClienteId] = useState("");
  const [selectedClienteName, setSelectedClienteName] = useState("Consumidor Final");
  const [newClienteName, setNewClienteName] = useState("");
  const [newClientePhone, setNewClientePhone] = useState("");
  const [isCreatingCliente, setIsCreatingCliente] = useState(false);
  const [isRegisteringClient, setIsRegisteringClient] = useState(false);
  const [pedidoEstado, setPedidoEstado] = useState("Pendiente");
  const [notas, setNotas] = useState("");

  const normalizeText = (value) =>
    value
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const availableProducts = catalinas.filter((c) => {
    if (c.disponible === false) return false;
    if (selectedCategory === 'todos') return true;
    if (selectedCategory === 'catalinas') return c.categoria !== 'helados';
    if (selectedCategory === 'helados') return c.categoria === 'helados';
    return true;
  });

  const handleProductClick = (product) => {
    if (product.categoria === 'helados') {
      setSelectedIceCream(product);
    } else {
      addToCart(product);
    }
  };

  const addToCart = (productToAdd) => {
    const existing = cart.find((item) => item._id === productToAdd._id);
    if (existing) {
      setCart(
        cart.map((item) =>
          item._id === productToAdd._id
            ? { ...item, cantidad: item.cantidad + (productToAdd.cantidad || 1) }
            : item
        )
      );
    } else {
      setCart([...cart, { ...productToAdd, cantidad: productToAdd.cantidad || 1 }]);
    }
  };

  const removeFromCart = (itemId) => {
    const existing = cart.find((item) => item._id === itemId);
    if (!existing) return;
    if (existing.cantidad === 1) {
      setCart(cart.filter((item) => item._id !== itemId));
    } else {
      setCart(
        cart.map((item) =>
          item._id === itemId
            ? { ...item, cantidad: item.cantidad - 1 }
            : item
        )
      );
    }
  };

  const totalUSD = cart.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const parsedExchangeRate = Number(tasaCambio);
  const totalBs = tasaCambio && Number.isFinite(parsedExchangeRate) && parsedExchangeRate > 0
    ? (totalUSD * parsedExchangeRate).toFixed(2)
    : null;
  const totalItems = cart.reduce((acc, item) => acc + item.cantidad, 0);

  const normalizedSearch = normalizeText(clienteSearch);

  const filteredClientes = clientes.filter((cliente) => {
    if (!normalizedSearch) return true;
    const nombre = normalizeText(cliente.nombre || '');
    const email = normalizeText(cliente.email || '');
    return nombre.includes(normalizedSearch) || email.includes(normalizedSearch);
  });

  const selectCliente = (cliente) => {
    setSelectedClienteId(cliente.userId || cliente._id || '');
    setSelectedClienteName(cliente.nombre || 'Cliente Registrado');
    setClienteSearch(cliente.nombre || '');
    setClienteDropdownOpen(false);
  };

  const handleClearSelectedCliente = () => {
    setSelectedClienteId('');
    setSelectedClienteName('Consumidor Final');
    setClienteSearch('');
    setClienteDropdownOpen(false);
  };

  const handleCreateNewCliente = async () => {
    if (!newClienteName.trim()) return;
    if (!token) {
      showModal({ title: "Sesión inválida", message: "No se encontró token de autenticación." });
      return;
    }

    try {
      setIsCreatingCliente(true);
      const created = await createAdminCliente(token, {
        nombre: newClienteName.trim(),
        phone: newClientePhone.trim() || undefined,
      });
      setIsRegisteringClient(false);
      showModal({
        title: "Cliente creado",
        message: `Cliente ${created.nombre} registrado con éxito.`,
      });
      setSelectedClienteId(created.userId || created._id || "");
      setSelectedClienteName(created.nombre);
      setClienteSearch(created.nombre);
      setNewClienteName("");
      setNewClientePhone("");
      refreshClientes();
    } catch (error) {
      showModal({ title: "Error al crear cliente", message: error.message || "No se pudo registrar el cliente." });
    } finally {
      setIsCreatingCliente(false);
    }
  };

  const handleProcessSale = async () => {
    if (cart.length === 0) {
      showModal({ title: "Carrito vacío", message: "Debes agregar productos para la venta." });
      return;
    }
    if (moneda === "Bs" && (!Number.isFinite(parsedExchangeRate) || parsedExchangeRate <= 0)) {
      showModal({ title: "Tasa requerida", message: "Ingresa una tasa de cambio válida para operaciones en Bs." });
      return;
    }

    const orderData = {
      clienteNombre: selectedClienteName || "Consumidor Final",
      userId: selectedClienteId || "",
      items: cart.map((item) => ({
        nombre: item.nombre,
        sabor: item.sabor,
        presentacion: item.presentacion,
        categoria: item.categoria || 'catalinas',
        precio: item.precio,
        cantidad: item.cantidad,
        costoProduccion: item.costoProduccion,
      })),
      total: parseFloat(totalUSD.toFixed(2)),
      tipoVenta: "Venta Omnicanal",
      estado: pedidoEstado,
      pagado: 0,
      metodoPago,
      monedaPago: moneda,
      notas,
    };

    try {
      await createOrder(orderData);
      showModal({ title: "Venta registrada", message: "El pedido se creó correctamente." });
      setCart([]);
      setIsMobileCartOpen(false);
      setPedidoEstado("Pendiente");
      setTasaCambio("");
      setNotas("");
      setSelectedClienteId("");
      setSelectedClienteName("Consumidor Final");
    } catch (error) {
      showModal({
        title: "Error al registrar venta",
        message: error.message || "No se pudo registrar la venta. Inténtalo de nuevo.",
      });
    }
  };

  if (loading || adminLoading) return <div className="p-8 text-center bg-surface-bg h-full">Cargando POS...</div>;

  return (
    <div className="flex flex-col md:flex-row h-full w-full bg-surface-bg overflow-hidden relative">
      {/* PANEL IZQUIERDO: PRODUCTOS */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 no-scrollbar h-full pb-40 md:pb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 font-['Inter']">Centro de Creación de Pedidos</h2>

        {/* Filtros por Categoría */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { key: 'todos', label: 'Todos' },
            { key: 'catalinas', label: '🥖 Catalinas' },
            { key: 'helados', label: '🍧 Helados Artesanales' },
          ].map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setSelectedCategory(filter.key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                selectedCategory === filter.key
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-surface-card text-gray-700 border border-surface-border hover:bg-surface-border'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Grid de Productos */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {availableProducts.map((c) => {
            const isIceCream = c.categoria === 'helados';
            return (
              <button
                key={c._id}
                onClick={() => handleProductClick(c)}
                className={`bg-surface-card rounded-card p-4 shadow-sm hover:shadow-md transition-all active:scale-95 flex flex-col items-center border group focus:outline-none ${
                  isIceCream ? 'border-pink-200 hover:border-pink-300' : 'border-surface-border'
                }`}
              >
                <div className={`w-24 h-24 mb-3 flex items-center justify-center rounded-full transition-colors ${
                  isIceCream ? 'bg-pink-100 group-hover:bg-pink-200' : 'bg-brand-50 group-hover:bg-brand-100'
                }`}>
                  {c.imageUrl ? (
                    <img src={c.imageUrl} alt={c.nombre} className="w-16 h-16 object-contain drop-shadow-md" />
                  ) : (
                    <span className="text-3xl font-bold">{isIceCream ? '🍧' : '🥖'}</span>
                  )}
                </div>
                <h3 className="font-bold text-gray-800 text-center leading-tight mb-1 text-sm">{c.nombre}</h3>
                <span className={`font-bold px-3 py-1 rounded-full text-xs ${
                  isIceCream ? 'bg-pink-50 text-pink-700' : 'bg-brand-50 text-brand-600'
                }`}>
                  ${Number(c.precio || 2.50).toFixed(2)} {isIceCream ? '(Personalizable)' : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BOTON FLOTANTE MOBILE */}
      <button
        onClick={() => setIsMobileCartOpen(true)}
        className="fixed bottom-28 right-4 z-40 bg-brand-500 text-white w-16 h-16 rounded-full shadow-2xl md:hidden transition-transform active:scale-95 flex items-center justify-center focus:outline-none"
      >
        <span className="text-2xl">🛒</span>
        {totalItems > 0 && (
          <span className="absolute -top-1 -right-1 bg-status-danger text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full border-2 border-white shadow-sm">
            {totalItems}
          </span>
        )}
      </button>

      {/* PANEL DERECHO: TICKET DE VENTA */}
      {isMobileCartOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileCartOpen(false)}
        />
      )}

      <div className={`fixed bottom-20 left-0 w-full md:w-96 bg-surface-card shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)] border-l border-surface-border flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-6rem)] z-40 md:z-10 transition-transform duration-300 md:static ${isMobileCartOpen ? 'translate-y-0 rounded-t-card' : 'translate-y-full md:translate-y-0'}`}>
        <div className="p-5 border-b border-surface-border shrink-0 flex justify-between items-center bg-surface-card rounded-t-card md:rounded-none">
          <div>
            <h3 className="text-xl font-bold text-gray-800">Ticket de Venta</h3>
            <p className="text-sm text-gray-500">Registra cualquier venta sin cerrar sesión.</p>
          </div>
          <button
            onClick={() => setIsMobileCartOpen(false)}
            className="md:hidden p-2 bg-surface-bg rounded-full text-gray-500 hover:bg-surface-border"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-surface-bg">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <span className="text-5xl mb-3">🛒</span>
              <p>El carrito está vacío</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item._id} className="flex justify-between items-center bg-surface-card p-3 rounded-card border border-surface-border shadow-sm">
                <div className="flex-1 mr-3 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-xs">{item.categoria === 'helados' ? '🍧' : '🥖'}</span>
                    <h4 className="font-semibold text-gray-800 truncate">{item.nombre}</h4>
                  </div>
                  {item.presentacion && (
                    <p className="text-[11px] font-semibold text-pink-700">Formato: {item.presentacion}</p>
                  )}
                  <p className="text-xs text-gray-500">${Number(item.precio).toFixed(2)} c/u</p>
                </div>
                <div className="flex items-center gap-3 bg-surface-bg rounded-button px-2 border border-surface-border">
                  <button
                    onClick={() => removeFromCart(item._id)}
                    className="w-8 h-8 flex items-center justify-center text-status-danger text-lg font-bold hover:bg-status-danger/10 rounded"
                  >
                    -
                  </button>
                  <span className="font-bold w-4 text-center text-gray-700">{item.cantidad}</span>
                  <button
                    onClick={() => addToCart(item)}
                    className="w-8 h-8 flex items-center justify-center text-status-success text-lg font-bold hover:bg-status-success/10 rounded"
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}

          {/* CRM Cliente */}
          <div className="space-y-3 bg-surface-card rounded-card border border-surface-border p-4 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-800">Cliente / CRM</p>
                <p className="text-xs text-gray-500">Selecciona cliente o usa Consumidor Final.</p>
              </div>
              <span className="rounded-full bg-brand-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-700">Omnicanal</span>
            </div>
            <div className="relative">
              <input
                type="text"
                value={clienteSearch}
                onChange={(e) => {
                  setClienteSearch(e.target.value);
                  setClienteDropdownOpen(true);
                }}
                onFocus={() => setClienteDropdownOpen(true)}
                onBlur={() => setTimeout(() => setClienteDropdownOpen(false), 150)}
                placeholder="Buscar cliente..."
                className="w-full rounded-button border border-surface-border px-3 py-2 text-sm text-gray-700 focus:ring-1 focus:ring-brand-500 focus:border-brand-500 bg-surface-bg outline-none"
              />
              {clienteDropdownOpen && (
                <div className="absolute z-20 mt-2 w-full rounded-card border border-surface-border bg-white shadow-lg max-h-72 overflow-y-auto">
                  {filteredClientes.length > 0 ? (
                    filteredClientes.map((cliente) => (
                      <button
                        key={cliente.userId ?? cliente._id}
                        type="button"
                        onMouseDown={() => selectCliente(cliente)}
                        className="w-full text-left px-4 py-3 hover:bg-brand-50"
                      >
                        <div className="text-sm font-semibold text-slate-800">{cliente.nombre}</div>
                        <div className="text-xs text-gray-500">{cliente.email || 'Sin email registrado'}</div>
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm text-gray-500">Ningún cliente coincide con "{clienteSearch}"</div>
                  )}
                  {clienteSearch.trim() && (
                    <button
                      type="button"
                      onMouseDown={() => {
                        setIsRegisteringClient(true);
                        setNewClienteName(clienteSearch.trim());
                        setNewClientePhone('');
                      }}
                      className="w-full text-left border-t border-surface-border px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50"
                    >
                      + Registrar "{clienteSearch.trim()}" como nuevo cliente
                    </button>
                  )}
                </div>
              )}
            </div>
            {selectedClienteId && selectedClienteName !== 'Consumidor Final' ? (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-full border border-brand-200 bg-brand-50 px-4 py-2 text-sm text-slate-700">
                <span>👤 {selectedClienteName}</span>
                <button
                  type="button"
                  onClick={handleClearSelectedCliente}
                  className="text-brand-600 font-semibold hover:text-brand-700"
                >
                  (x)
                </button>
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setIsRegisteringClient(true)}
              className="w-full rounded-button border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100 transition"
            >
              Registrar Nuevo Cliente Físico
            </button>
          </div>

          {/* Formas y Pago */}
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-[0.12em]">Método de Pago</p>
              <select
                value={metodoPago}
                onChange={(e) => {
                  setMetodoPago(e.target.value);
                }}
                className="mt-2 w-full rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm text-gray-700 focus:ring-1 focus:ring-brand-500 focus:border-brand-500 outline-none"
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Transferencia/Pago Móvil">Digital</option>
              </select>
            </div>
            <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-[0.12em]">Moneda</p>
              <div className="mt-2 flex rounded-button overflow-hidden border border-surface-border">
                <button
                  className={`flex-1 py-2 text-sm font-bold transition ${moneda === "USD" ? "bg-brand-500 text-white" : "bg-surface-bg text-gray-600 hover:bg-surface-border"}`}
                  onClick={() => setMoneda("USD")}
                >
                  USD
                </button>
                <button
                  className={`flex-1 py-2 text-sm font-bold transition ${moneda === "Bs" ? "bg-brand-500 text-white" : "bg-surface-bg text-gray-600 hover:bg-surface-border"}`}
                  onClick={() => setMoneda("Bs")}
                >
                  Bs
                </button>
              </div>
              {moneda === "Bs" && (
                <div className="mt-3 space-y-2">
                  <label className="block text-xs font-semibold text-gray-600" htmlFor="pos-exchange-rate">
                    Tasa de cambio (Bs por USD)
                  </label>
                  <input
                    id="pos-exchange-rate"
                    type="number"
                    min="0"
                    step="any"
                    value={tasaCambio}
                    onChange={(event) => setTasaCambio(event.target.value)}
                    className="w-full rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-brand-500"
                    placeholder="Ej. 40.00"
                  />
                  <p className="text-xs font-semibold text-slate-600">
                    Total de referencia: {totalBs ? `Bs ${totalBs}` : "Ingresa la tasa para calcular"}
                  </p>
                  <p className="text-xs text-slate-500">El pedido y los reportes se guardan en USD. La moneda seleccionada se conserva; el pago se registra al confirmarlo.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-auto sticky bottom-0 bg-surface-card border-t border-surface-border p-4 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)] z-10">
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-500 font-bold">Total</span>
            <div className="text-right">
              <div className="text-3xl font-black text-gray-800">${totalUSD.toFixed(2)}</div>
              {moneda === "Bs" && totalBs && (
                <div className="text-sm font-semibold text-gray-500">Referencia: Bs {totalBs}</div>
              )}
            </div>
          </div>
          <button
            onClick={handleProcessSale}
            disabled={cart.length === 0}
            className={`w-full py-4 text-white font-bold rounded-button shadow-lg transition-transform text-lg active:scale-95 flex items-center justify-center gap-2 ${
              cart.length === 0 ? "bg-gray-300 cursor-not-allowed shadow-none" : "bg-brand-500 hover:bg-brand-600 hover:shadow-xl"
            }`}
          >
            <span>Procesar Venta</span>
            <span>✓</span>
          </button>
        </div>
      </div>

      {/* Modal de Personalización de Helado */}
      <IceCreamOptionModal
        open={Boolean(selectedIceCream)}
        product={selectedIceCream}
        onClose={() => setSelectedIceCream(null)}
        onAddToCart={(item) => addToCart(item)}
      />
    </div>
  );
}
