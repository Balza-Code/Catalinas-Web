import React, { useState, useEffect } from 'react';
import Modal from './Modal';

const DEFAULT_SABORES = ['Mantecado', 'Chocolate', 'Fresa', 'Coco', 'Galleta Oreo', 'Ron con Pasas'];
const DEFAULT_PRESENTACIONES = [
  { id: 'paleta', nombre: 'Paleta', precio: 1.50 },
  { id: 'vasito', nombre: 'Vasito', precio: 2.00 },
  { id: 'tina', nombre: 'Tina', precio: 2.50 },
  { id: 'litro', nombre: 'Litro', precio: 6.00 },
];

export default function IceCreamOptionModal({
  open = false,
  product = null,
  onClose = () => {},
  onAddToCart = () => {},
}) {
  const [selectedSabor, setSelectedSabor] = useState('Coco');
  const [selectedPresentacion, setSelectedPresentacion] = useState(DEFAULT_PRESENTACIONES[2]); // Tina
  const [cantidad, setCantidad] = useState(1);

  const availableSabores = product?.sabores && product.sabores.length > 0 ? product.sabores : DEFAULT_SABORES;
  const availablePresentaciones = product?.presentaciones && product.presentaciones.length > 0 ? product.presentaciones : DEFAULT_PRESENTACIONES;

  useEffect(() => {
    if (product) {
      const initialSabor = availableSabores[0] || 'Coco';
      const initialPres = availablePresentaciones.find(p => p.id === 'tina') || availablePresentaciones[0];
      setSelectedSabor(initialSabor);
      setSelectedPresentacion(initialPres);
      setCantidad(1);
    }
  }, [product]);

  if (!open || !product) return null;

  const unitPrice = Number(selectedPresentacion?.precio || product.precio || 2.50);
  const totalPrice = (unitPrice * cantidad).toFixed(2);

  const handleConfirm = () => {
    const itemToAdd = {
      _id: `${product._id}_${selectedSabor.toLowerCase()}_${selectedPresentacion.id}_${Date.now()}`,
      productId: product._id,
      nombre: `${product.nombre} - ${selectedSabor}`,
      rawNombre: product.nombre,
      sabor: selectedSabor,
      presentacion: selectedPresentacion.nombre,
      categoria: 'helados',
      precio: unitPrice,
      cantidad,
      costoProduccion: product.costoProduccion,
      imageUrl: product.imageUrl,
    };
    onAddToCart(itemToAdd);
    onClose();
  };

  return (
    <Modal open={open} title="Personaliza tu Helado Artesanal 🍧" onClose={onClose}>
      <div className="space-y-5">
        <div className="rounded-card border border-pink-200 bg-pink-50/50 p-4">
          <h3 className="text-lg font-black text-pink-950">{product.nombre}</h3>
          <p className="text-xs text-pink-800 mt-1">{product.descripcion || 'Helado artesanal cremoso elaborados con ingredientes de primera calidad.'}</p>
        </div>

        {/* Seleccionar Sabor */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            1. Selecciona el Sabor
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {availableSabores.map((sabor) => (
              <button
                key={sabor}
                type="button"
                onClick={() => setSelectedSabor(sabor)}
                className={`py-2 px-3 text-xs font-bold rounded-button border transition ${
                  selectedSabor === sabor
                    ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                    : 'bg-surface-card text-slate-700 border-surface-border hover:bg-pink-50'
                }`}
              >
                {sabor}
              </button>
            ))}
          </div>
        </div>

        {/* Seleccionar Presentación */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            2. Selecciona la Presentación / Empaque
          </label>
          <div className="grid grid-cols-2 gap-2">
            {availablePresentaciones.map((pres) => (
              <button
                key={pres.id}
                type="button"
                onClick={() => setSelectedPresentacion(pres)}
                className={`p-3 rounded-button border text-left transition flex items-center justify-between ${
                  selectedPresentacion?.id === pres.id
                    ? 'bg-pink-500 text-white border-pink-500 shadow-sm'
                    : 'bg-surface-card text-slate-800 border-surface-border hover:bg-pink-50'
                }`}
              >
                <div>
                  <p className="text-sm font-bold">{pres.nombre}</p>
                  <p className={`text-xs ${selectedPresentacion?.id === pres.id ? 'text-pink-100' : 'text-slate-500'}`}>Formatos individuales o familiares</p>
                </div>
                <span className={`text-sm font-black ${selectedPresentacion?.id === pres.id ? 'text-white' : 'text-pink-600'}`}>
                  ${Number(pres.precio).toFixed(2)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Seleccionar Cantidad */}
        <div className="flex items-center justify-between border-t border-surface-border pt-4">
          <span className="text-sm font-bold text-slate-700">Cantidad</span>
          <div className="flex items-center gap-3 bg-surface-bg rounded-button px-3 py-1 border border-surface-border">
            <button
              type="button"
              onClick={() => setCantidad(Math.max(1, cantidad - 1))}
              className="w-7 h-7 flex items-center justify-center font-bold text-pink-600 text-lg hover:bg-pink-100 rounded"
            >
              -
            </button>
            <span className="font-black text-slate-800 text-sm w-4 text-center">{cantidad}</span>
            <button
              type="button"
              onClick={() => setCantidad(cantidad + 1)}
              className="w-7 h-7 flex items-center justify-center font-bold text-pink-600 text-lg hover:bg-pink-100 rounded"
            >
              +
            </button>
          </div>
        </div>

        {/* Confirm Action Button */}
        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-3.5 bg-pink-600 hover:bg-pink-700 text-white font-bold text-base rounded-button shadow-md transition-all flex items-center justify-center gap-2"
        >
          <span>Añadir al Pedido</span>
          <span>(${totalPrice} USD)</span>
        </button>
      </div>
    </Modal>
  );
}
