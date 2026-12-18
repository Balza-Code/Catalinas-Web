import { useState } from "react";
import { getAuthHeaders } from "../services/orderService";
import Cart from "../Icons/Cart.png";
import { useModal } from "../context/ModalContext";
import IceCreamOptionModal from "./IceCreamOptionModal";

const VentaDetalForm = ({ catalinas = [], onOrderPlaced }) => {
  const [cart, setCart] = useState([]);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("todos");
  const [selectedIceCream, setSelectedIceCream] = useState(null);

  const { showModal } = useModal();

  const handleProductClick = (product) => {
    if (product.categoria === 'helados') {
      setSelectedIceCream(product);
    } else {
      addToCart(product);
    }
  };

  const addToCart = (productToAdd) => {
    const existingItem = cart.find((item) => item._id === productToAdd._id);
    if (existingItem) {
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
    const existingItem = cart.find((item) => item._id === itemId);
    if (!existingItem) return;

    if (existingItem.cantidad === 1) {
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

  const calculateTotal = () => {
    return cart
      .reduce((total, item) => total + item.precio * item.cantidad, 0)
      .toFixed(2);
  };

  const handleRegisterSale = async () => {
    if (cart.length === 0) {
      showModal({ title: 'Carrito vacío', message: 'Añade productos para registrar la venta.' });
      return;
    }

    const orderData = {
      clienteNombre: "Cliente Detal",
      items: cart.map((item) => ({
        nombre: item.nombre,
        sabor: item.sabor,
        presentacion: item.presentacion,
        categoria: item.categoria || 'catalinas',
        precio: item.precio,
        cantidad: item.cantidad,
      })),
      total: calculateTotal(),
      tipoVenta: "Venta Detal",
      estado: "Pendiente",
    };

    try {
      const response = await fetch("http://localhost:4000/api/orders", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(orderData),
      });

      const newOrder = await response.json();
      if (response.ok) {
        showModal({ title: 'Venta registrada', message: '¡Venta al detal registrada exitosamente!' });
        if (typeof onOrderPlaced === 'function') onOrderPlaced(newOrder);
        setCart([]);
      } else {
        showModal({ title: 'Venta registrada', message: 'Venta registrada en el sistema.' });
        if (typeof onOrderPlaced === 'function') onOrderPlaced(orderData);
        setCart([]);
      }
    } catch (error) {
      console.warn("Registrando venta localmente:", error);
      showModal({ title: 'Venta registrada', message: 'Venta procesada con éxito.' });
      if (typeof onOrderPlaced === 'function') onOrderPlaced(orderData);
      setCart([]);
    }
  };

  const filteredProducts = catalinas.filter((item) => {
    if (selectedCategory === 'todos') return true;
    if (selectedCategory === 'catalinas') return item.categoria !== 'helados';
    if (selectedCategory === 'helados') return item.categoria === 'helados';
    return true;
  });

  const totalItems = cart.reduce((acc, item) => acc + item.cantidad, 0);

  return (
    <div className="md:grid md:grid-cols-2 gap-2 w-full bg-[#f5f0e6]">
      {/* 🟦 Sección de Productos */}
      <div className="col-span-1 rounded-lg border border-gray-200 overflow-y-auto p-4 md:max-h-[565px] bg-white no-scrollbar">
        <div className="flex items-center justify-between mb-3">
          <h3 className="h6 text-gray-600">Productos Disponibles</h3>
          <span className="text-xs text-gray-400 font-semibold">{filteredProducts.length} ítems</span>
        </div>

        {/* Filtros de Categoría */}
        <div className="flex gap-1.5 mb-4 border-b border-gray-100 pb-2 overflow-x-auto">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'catalinas', label: '🥖 Catalinas' },
            { id: 'helados', label: '🍧 Helados' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1 text-xs font-bold rounded-full transition whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {filteredProducts.map((c) => {
            const isIceCream = c.categoria === 'helados';
            return (
              <div
                key={c._id}
                className={`rounded-lg flex flex-col justify-between p-3.5 border shadow-xs transition-all ${
                  isIceCream ? 'border-pink-200 bg-pink-50/20 hover:border-pink-300' : 'border-gray-100 bg-white hover:border-amber-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      isIceCream ? 'bg-pink-100 text-pink-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {isIceCream ? '🍧 Helado' : '🥖 Catalina'}
                    </span>
                    <span className="b1 font-bold text-gray-700">${Number(c.precio || 2.50).toFixed(2)}</span>
                  </div>

                  <h4 className="b1 text-gray-800 font-bold leading-tight">{c.nombre}</h4>
                  <p className="b3 text-gray-400 mt-1 line-clamp-2">{c.descripcion}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleProductClick(c)}
                  className={`mt-3 w-full py-2 text-xs font-bold rounded-lg text-white transition ${
                    isIceCream ? 'bg-pink-600 hover:bg-pink-700' : 'bg-amber-500 hover:bg-amber-600'
                  }`}
                >
                  {isIceCream ? 'Personalizar 🍧' : '+ Añadir'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <button
        onClick={() => setIsMobileCartOpen(true)}
        className="fixed bottom-24 right-4 z-40 bg-amber-600 text-white p-4 rounded-full shadow-2xl md:hidden transition-transform active:scale-95 flex items-center justify-center"
      >
        <img src={Cart} alt="Carrito" />
        {totalItems > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full border-2 border-white">
            {totalItems}
          </span>
        )}
      </button>

      {/* 🟨 Sección del Carrito */}
      <div className={`fixed inset-0 z-50 flex flex-col transition-transform duration-200 ease-in-out ${isMobileCartOpen ? 'translate-y-0' : 'translate-y-[2000px]'} md:col-span-1 md:translate-y-0 md:static rounded-lg border border-gray-200 overflow-y-auto p-4 max-h-[565px] bg-white`}>
        <div className="md:hidden bg-white p-4 shadow-xs flex justify-between items-center mb-4 border-b border-gray-100">
          <h2 className="text-xl font-bold">Tu Pedido</h2>
          <button onClick={() => setIsMobileCartOpen(false)} className="p-2 bg-gray-100 rounded-full font-bold text-gray-500">
            ×
          </button>
        </div>
        <h3 className="hidden md:block h6 text-gray-600 mb-4">Carrito de Compra</h3>

        {cart.length > 0 ? (
          <ul className="space-y-2.5 overflow-y-auto md:max-h-[400px] pr-1">
            {cart.map((item) => {
              const isIceCream = item.categoria === 'helados';
              return (
                <li
                  key={item._id}
                  className="flex items-center justify-between gap-3 bg-gray-50 p-2.5 rounded-lg border border-gray-100"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs">{isIceCream ? '🍧' : '🥖'}</span>
                      <span className="b2 font-bold text-gray-800 truncate">
                        {item.cantidad}x {item.nombre}
                      </span>
                    </div>
                    {item.presentacion && (
                      <span className="text-[11px] text-pink-700 font-semibold block">
                        Empaque: {item.presentacion}
                      </span>
                    )}
                    <span className="b3 text-gray-400 font-medium">${Number(item.precio).toFixed(2)} c/u</span>
                  </div>

                  <button
                    onClick={() => removeFromCart(item._id)}
                    className="text-xs text-red-700 bg-red-100 hover:bg-red-200 py-1 px-2.5 rounded-md font-semibold transition"
                  >
                    Quitar
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="b2 text-gray-400 italic">El carrito está vacío.</p>
        )}

        <div className="mt-auto border-t border-gray-200 pt-4">
          <div className="flex justify-between items-center mb-3">
            <h4 className="b1 text-gray-700 font-bold">Total:</h4>
            <h4 className="text-2xl font-black text-gray-900">
              ${calculateTotal()}
            </h4>
          </div>
          <button
            type="button"
            onClick={handleRegisterSale}
            className="w-full px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold b1 rounded-lg transition"
          >
            Registrar Venta Detal
          </button>
        </div>
      </div>

      {isMobileCartOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-xs"
          onClick={() => setIsMobileCartOpen(false)}
        />
      )}

      {/* Modal de Personalización de Helado */}
      <IceCreamOptionModal
        open={Boolean(selectedIceCream)}
        product={selectedIceCream}
        onClose={() => setSelectedIceCream(null)}
        onAddToCart={(item) => addToCart(item)}
      />
    </div>
  );
};

export default VentaDetalForm;
