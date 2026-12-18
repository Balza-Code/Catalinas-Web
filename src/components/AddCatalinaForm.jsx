import { useState } from "react";
import { getAuthHeaders } from "../services/orderService";
import { useModal } from "../context/ModalContext";

const DEFAULT_SABORES = ['Mantecado', 'Chocolate', 'Fresa', 'Coco', 'Galleta Oreo', 'Ron con Pasas'];
const DEFAULT_PRESENTACIONES = [
  { id: 'paleta', nombre: 'Paleta', precio: 1.50 },
  { id: 'vasito', nombre: 'Vasito', precio: 2.00 },
  { id: 'tina', nombre: 'Tina', precio: 2.50 },
  { id: 'litro', nombre: 'Litro', precio: 6.00 },
];

const AddCatalinaForm = ({ onCatalinaAdded }) => {
  const [categoria, setCategoria] = useState('catalinas');
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [tipoVenta, setTipoVenta] = useState('ambos');
  
  // Atributos de Helados
  const [sabores, setSabores] = useState(DEFAULT_SABORES);
  const [nuevoSabor, setNuevoSabor] = useState("");
  const [presentaciones, setPresentaciones] = useState(DEFAULT_PRESENTACIONES);

  const { showModal } = useModal();

  const handleAddSabor = () => {
    if (!nuevoSabor.trim()) return;
    if (sabores.includes(nuevoSabor.trim())) return;
    setSabores([...sabores, nuevoSabor.trim()]);
    setNuevoSabor("");
  };

  const handleRemoveSabor = (saborToRemove) => {
    setSabores(sabores.filter((s) => s !== saborToRemove));
  };

  const handleUpdatePricePresentacion = (index, value) => {
    const updated = [...presentaciones];
    updated[index].precio = Math.max(0, parseFloat(value) || 0);
    setPresentaciones(updated);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nuevoProducto = {
      _id: `prod_${Date.now()}`,
      nombre: nombre.trim(),
      categoria,
      precio: categoria === 'helados' ? (presentaciones[2]?.precio || 2.50) : Number(precio),
      descripcion: descripcion.trim(),
      tipoVenta,
      disponible: true,
      ...(categoria === 'helados' ? { sabores, presentaciones } : {}),
    };

    try {
      const response = await fetch("http://localhost:4000/api/catalinas", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(nuevoProducto),
      });

      const data = await response.json();

      if (response.ok) {
        onCatalinaAdded(data);
        showModal({ title: 'Producto Creado', message: `¡${data.nombre} añadido exitosamente!` });
      } else {
        // En caso de modo desconectado o error de backend, agregar localmente
        onCatalinaAdded(nuevoProducto);
        showModal({ title: 'Producto Guardado Localmente', message: `¡${nuevoProducto.nombre} ha sido añadido a la lista!` });
      }

      // Reset Form
      setNombre("");
      setPrecio("");
      setDescripcion("");
    } catch (error) {
      console.warn("Fallo de conexión backend, guardando producto localmente:", error);
      onCatalinaAdded(nuevoProducto);
      showModal({ title: 'Producto Guardado', message: `¡${nuevoProducto.nombre} añadido al catálogo activo!` });
      setNombre("");
      setPrecio("");
      setDescripcion("");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface-card border border-surface-border p-6 rounded-card w-full space-y-4 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-surface-border pb-3">
        <h3 className="text-lg font-black text-slate-800">Agregar Nuevo Producto</h3>
        <span className="text-xs font-semibold px-2.5 py-1 bg-brand-50 text-brand-700 rounded-full">
          Catálogo Multiproducto
        </span>
      </div>

      {/* Selector de Categoría */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          Categoría de Producto
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setCategoria('catalinas')}
            className={`py-2.5 px-3 rounded-button font-bold text-sm flex items-center justify-center gap-2 border transition ${
              categoria === 'catalinas'
                ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                : 'bg-surface-bg text-slate-700 border-surface-border hover:bg-slate-100'
            }`}
          >
            <span>🥖</span> Catalinas
          </button>
          <button
            type="button"
            onClick={() => setCategoria('helados')}
            className={`py-2.5 px-3 rounded-button font-bold text-sm flex items-center justify-center gap-2 border transition ${
              categoria === 'helados'
                ? 'bg-pink-500 text-white border-pink-500 shadow-sm'
                : 'bg-surface-bg text-slate-700 border-surface-border hover:bg-slate-100'
            }`}
          >
            <span>🍧</span> Helados Artesanales
          </button>
        </div>
      </div>

      {/* Nombre */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Nombre del Producto *
        </label>
        <input
          type="text"
          placeholder={categoria === 'helados' ? 'Ej: Helado Artesanal de Fresa' : 'Ej: Catalina Rellena de Arequipe'}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          className="w-full px-3 py-2 text-sm rounded-button border border-surface-border bg-surface-bg focus:outline-none focus:border-brand-500 focus:bg-white"
        />
      </div>

      {/* Si es Catalina -> Precio Base */}
      {categoria === 'catalinas' && (
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Precio ($ USD) *
          </label>
          <input
            type="number"
            step="0.01"
            placeholder="0.00"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            required
            className="w-full px-3 py-2 text-sm rounded-button border border-surface-border bg-surface-bg focus:outline-none focus:border-brand-500 focus:bg-white"
          />
        </div>
      )}

      {/* Configuración Dinámica de Helados (Presentaciones + Sabores) */}
      {categoria === 'helados' && (
        <div className="space-y-4 rounded-card bg-pink-50/60 border border-pink-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-pink-900">
            🍧 Configuración de Helados Artesanales
          </p>

          {/* Precios por Presentación */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Presentaciones y Precios ($ USD)
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {presentaciones.map((pres, idx) => (
                <div key={pres.id} className="bg-white p-2 rounded-button border border-pink-200 shadow-2xs">
                  <span className="block text-[11px] font-bold text-slate-600">{pres.nombre}</span>
                  <div className="mt-1 flex items-center gap-1">
                    <span className="text-xs text-slate-400">$</span>
                    <input
                      type="number"
                      step="0.10"
                      value={pres.precio}
                      onChange={(e) => handleUpdatePricePresentacion(idx, e.target.value)}
                      className="w-full text-sm font-bold text-slate-800 outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Gestión de Sabores */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sabores / Variantes Disponibles
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={nuevoSabor}
                onChange={(e) => setNuevoSabor(e.target.value)}
                placeholder="Añadir sabor..."
                className="flex-1 px-3 py-1.5 text-xs rounded-button border border-surface-border bg-white outline-none"
              />
              <button
                type="button"
                onClick={handleAddSabor}
                className="px-3 py-1.5 text-xs font-bold bg-pink-600 text-white rounded-button hover:bg-pink-700"
              >
                + Añadir
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sabores.map((sabor) => (
                <span
                  key={sabor}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-pink-200 text-pink-800"
                >
                  {sabor}
                  <button
                    type="button"
                    onClick={() => handleRemoveSabor(sabor)}
                    className="hover:text-red-600 font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tipo de Venta / Canal */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Disponible en Canal:</label>
        <select
          value={tipoVenta}
          onChange={(e) => setTipoVenta(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-button border border-surface-border bg-surface-bg outline-none focus:border-brand-500"
        >
          <option value="ambos">Ambos (POS / Venta Física y Tienda Online)</option>
          <option value="online">Solo Tienda Online (Clientes registrados)</option>
          <option value="detal">Solo POS / Venta Física al Detal</option>
        </select>
      </div>

      {/* Descripción */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción</label>
        <textarea
          placeholder="Descripción o ingredientes..."
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 text-sm rounded-button border border-surface-border bg-surface-bg resize-none outline-none focus:border-brand-500"
        />
      </div>

      <button
        type="submit"
        className="w-full py-3 px-4 bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm rounded-button shadow-sm transition-all"
      >
        + Registrar {categoria === 'helados' ? 'Helado Artesanal' : 'Catalina'}
      </button>
    </form>
  );
};

export default AddCatalinaForm;
