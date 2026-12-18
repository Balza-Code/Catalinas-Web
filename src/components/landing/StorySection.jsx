import React from 'react';

export default function StorySection() {
  return (
    <section className="grid md:grid-cols-2 gap-6 items-center my-10">
      <div>
        <h2 className="text-3xl font-bold mb-4">Nuestra Historia</h2>
        <p className="text-lg text-slate-700 mb-4">
          Desde hace generaciones horneamos con recetas transmitidas entre manos. Cada tanda honra la tradición,
          usando ingredientes locales y procesos artesanales para ofrecerte postres que evocan casa.
        </p>
        <p className="text-slate-600">
          Nuestro compromiso es sencillo: sabor auténtico, producción responsable y atención cercana a cada cliente.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-[var(--card-cream)] h-36 flex items-center justify-center text-2xl">Foto 1</div>
        <div className="rounded-lg bg-[var(--card-cream)] h-36 flex items-center justify-center text-2xl">Foto 2</div>
        <div className="rounded-lg bg-[var(--card-cream)] h-36 flex items-center justify-center text-2xl">Foto 3</div>
        <div className="rounded-lg bg-[var(--card-cream)] h-36 flex items-center justify-center text-2xl">Foto 4</div>
      </div>
    </section>
  );
}
