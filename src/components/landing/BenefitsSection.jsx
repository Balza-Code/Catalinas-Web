import React from 'react';

export default function BenefitsSection() {
  return (
    <section className="my-12">
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-surface-border">
          <h3 className="text-2xl font-bold mb-3">Para el consumidor final</h3>
          <ul className="space-y-2 text-slate-700">
            <li>Compra fácil desde tu celular</li>
            <li>Pagos flexibles</li>
            <li>Productos frescos cada día</li>
          </ul>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm border border-surface-border">
          <h3 className="text-2xl font-bold mb-3">Para negocios</h3>
          <ul className="space-y-2 text-slate-700">
            <li>Fideliza clientes con surtidos constantes</li>
            <li>Precios y empaques pensados para tu negocio</li>
            <li>Logística y entregas prioritarias</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
