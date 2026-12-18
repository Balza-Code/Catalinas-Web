import React from 'react';
import CustomerStorefront from '../../components/CustomerStorefront';
import { useCatalinas } from '../../hooks/useCatalinas';

export default function ShowcaseSection({ initialCategory = 'todos', whatsappNumber }) {
  const { catalinas, loading } = useCatalinas();

  return (
    <section id="showcase" className="my-8">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold mb-4">Vitrina</h2>
        <p className="text-sm text-slate-600 mb-4">Explora nuestros productos y arma tu pedido.</p>
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <CustomerStorefront catalinas={catalinas || []} initialCategory={initialCategory} enableWhatsApp={true} whatsappNumber={whatsappNumber} />
        </div>
      </div>
    </section>
  );
}
