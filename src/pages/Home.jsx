import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HeroSection from '../components/landing/HeroSection';
import StorySection from '../components/landing/StorySection';
import ShowcaseSection from '../components/landing/ShowcaseSection';
import BenefitsSection from '../components/landing/BenefitsSection';

export default function Home() {
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    const subject = encodeURIComponent('Feedback App de Pedidos');
    const body = encodeURIComponent(feedback || 'Quiero dejar un comentario sobre la plataforma.');
    window.location.href = `mailto:contacto@catalinas.com?subject=${subject}&body=${body}`;
    setSent(true);
  };

  const handleShopClick = () => {
    const el = document.getElementById('showcase');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleB2BClick = () => {
    navigate('/login'); // Requiere login para B2B
  };

  const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER || '584141261150';

  return (
    <div className="min-h-screen text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <HeroSection onShopClick={handleShopClick} onB2BClick={handleB2BClick} />

        <StorySection />

        <ShowcaseSection initialCategory={'todos'} whatsappNumber={whatsappNumber} />

        <BenefitsSection />

        {/* Feedback section (ligera) */}
        <section className="mt-12 rounded-2xl border border-surface-border bg-white p-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold">Queremos escucharte</h2>
              <p className="text-slate-600 mt-2">¿Qué te gustaría ver en la plataforma? Ayúdanos a mejorar.</p>
            </div>

            <div className="w-full lg:max-w-md">
              <form onSubmit={handleSubmit} className="space-y-4">
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={4}
                  className="w-full rounded-md border border-surface-border p-3"
                  placeholder="Escribe tu sugerencia..."
                />
                <div className="flex items-center gap-4">
                  <button type="submit" className="bg-[var(--accent-chocolate)] text-white px-4 py-2 rounded-md font-bold">Enviar</button>
                  {sent && <span className="text-sm text-green-600 font-semibold">¡Gracias por tu aporte!</span>}
                </div>
              </form>
            </div>
          </div>
        </section>

        <footer className="mt-16 text-center pb-8">
          <p className="text-sm text-slate-400">© {new Date().getFullYear()} Catalinas de Ildefonso</p>
        </footer>
      </div>
    </div>
  );
}
