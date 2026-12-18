import React from 'react';
import { Link } from 'react-router-dom';

export default function HeroSection({ onShopClick, onB2BClick }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-card-cream border border-surface-border p-8 sm:p-12 mb-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-5xl sm:text-6xl font-extrabold leading-tight" style={{fontFamily:'var(--font-heading)'}}>
          Tradición que se disfruta hoy
        </h1>
        <p className="mt-4 text-lg text-slate-700 max-w-2xl">
          Receta familiar, postres frescos y helados artesanales — hechos con cariño y listos para tu mesa.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <button onClick={onShopClick} className="inline-flex items-center gap-3 rounded-md bg-[var(--accent-chocolate)] text-white px-6 py-3 font-bold shadow-lg hover:brightness-95">
            Haz tu pedido al detal
          </button>
          <button onClick={onB2BClick} className="inline-flex items-center gap-3 rounded-md bg-[var(--accent-chocolate-2)] text-white px-6 py-3 font-bold shadow-md hover:brightness-95">
            Compra al mayor para tu negocio
          </button>
        </div>
      </div>
    </section>
  );
}
