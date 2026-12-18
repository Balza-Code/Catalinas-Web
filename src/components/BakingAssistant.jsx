import React, { useEffect, useMemo, useRef, useState } from 'react';

const LEVELS = [
  {
    key: 'inferior',
    label: 'Nivel Inferior',
    duration: 15 * 60,
    warningAt: 10 * 60,
    warningMessage: '¡Voltear Bandeja Inferior!',
    finalMessage: 'Bandeja Inferior Lista',
    panelClass: 'border-amber-300 bg-amber-50/80',
    accentClass: 'bg-amber-500',
    badgeClass: 'bg-amber-500/10 text-amber-700',
  },
  {
    key: 'medio',
    label: 'Nivel Medio',
    duration: 20 * 60,
    warningAt: 5 * 60,
    warningMessage: '¡Voltear Bandeja Media!',
    finalMessage: 'Bandeja Media Lista',
    panelClass: 'border-sky-300 bg-sky-50/80',
    accentClass: 'bg-sky-500',
    badgeClass: 'bg-sky-500/10 text-sky-700',
  },
  {
    key: 'superior',
    label: 'Nivel Superior',
    duration: 20 * 60,
    warningAt: null,
    warningMessage: '¡Atención Nivel Superior! Voltear y revisar catalinas del fondo (se pueden arrebatar)',
    finalMessage: 'Bandeja Superior Lista',
    panelClass: 'border-rose-300 bg-rose-50/80',
    accentClass: 'bg-rose-500',
    badgeClass: 'bg-rose-500/10 text-rose-700',
  },
];

const formatTime = (seconds) => {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
};

function createTone(type = 'warning') {
  if (typeof window === 'undefined') return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const now = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type === 'final' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(type === 'final' ? 880 : 620, now);
  oscillator.frequency.exponentialRampToValueAtTime(type === 'final' ? 1320 : 440, now + 0.25);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.45);
  setTimeout(() => ctx.close(), 500);
}

export default function BakingAssistant({ activeBatch = null, onRegisterInventory = null }) {
  const createInitialLevels = () =>
    LEVELS.map((level) => ({
      ...level,
      remaining: level.duration,
      status: 'idle',
      flipped: false,
      warningTriggered: false,
      finalTriggered: false,
    }));

  const [levels, setLevels] = useState(createInitialLevels);
  const [isRunning, setIsRunning] = useState(false);
  const [toast, setToast] = useState('');
  const audioContextRef = useRef(null);

  useEffect(() => {
    if (!isRunning) return undefined;
    const interval = window.setInterval(() => {
      setLevels((prev) =>
        prev.map((level) => {
          if (level.status !== 'running' || level.remaining <= 0) return level;

          const nextRemaining = level.remaining - 1;
          const nextLevel = { ...level, remaining: nextRemaining };

          if (nextRemaining <= 0) {
            if (!level.finalTriggered) {
              nextLevel.status = 'done';
              nextLevel.finalTriggered = true;
              setToast(level.finalMessage);
              createTone('final');
            }
            return nextLevel;
          }

          if (level.key === 'superior') {
            const inWarningWindow = nextRemaining <= 10 * 60 && nextRemaining >= 8 * 60;
            if (!level.flipped && !level.warningTriggered && inWarningWindow) {
              nextLevel.warningTriggered = true;
              setToast(level.warningMessage);
              createTone('warning');
            }
          } else if (!level.flipped && !level.warningTriggered && nextRemaining <= level.warningAt) {
            nextLevel.warningTriggered = true;
            setToast(level.warningMessage);
            createTone('warning');
          }

          return nextLevel;
        }),
      );
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const audio = audioContextRef.current;
    if (audio) {
      audio.resume?.();
    }
  }, [isRunning]);

  const handleStart = () => {
    setLevels((prev) => prev.map((level) => ({ ...level, status: level.status === 'done' ? 'idle' : level.status, remaining: level.status === 'done' ? level.duration : level.remaining, warningTriggered: level.status === 'done' ? false : level.warningTriggered, finalTriggered: false, flipped: level.status === 'done' ? false : level.flipped })));
    setIsRunning(true);
    setLevels((prev) => prev.map((level) => ({ ...level, status: 'running' })));
    setToast('Tanda completa iniciada');
    createTone('warning');
  };

  const handlePause = () => {
    setIsRunning(false);
    setLevels((prev) => prev.map((level) => (level.status === 'running' ? { ...level, status: 'paused' } : level)));
    setToast('Tanda en pausa');
  };

  const handleReset = () => {
    setIsRunning(false);
    setLevels(createInitialLevels());
    setToast('Tanda reiniciada');
  };

  const handleCancel = () => {
    setIsRunning(false);
    setLevels(createInitialLevels());
    setToast('Tanda cancelada');
  };

  const handleFlip = (index) => {
    setLevels((prev) =>
      prev.map((level, levelIndex) => (levelIndex === index ? { ...level, flipped: true, warningTriggered: true } : level)),
    );
    setToast('Bandeja marcada como volteada');
    createTone('warning');
  };

  const allCompleted = useMemo(() => levels.every((level) => level.status === 'done'), [levels]);

  const handleRegisterInventory = async () => {
    if (!onRegisterInventory) return;
    setToast('Abriendo registro de inventario');
    await onRegisterInventory();
  };

  return (
    <section className="mb-8 rounded-card border border-surface-border bg-surface-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-500">Asistente de horneado</p>
          <h2 className="text-xl font-extrabold text-slate-800">🔥 Guía táctil de la tanda</h2>
          <p className="mt-1 text-sm text-slate-500">Controla los 3 niveles del horno con alertas visuales y sonoras, y registra la producción al terminar.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleStart}
            className="rounded-button bg-brand-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-600"
          >
            🔥 Iniciar Tanda Completa
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={handlePause}
          className="rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-surface-border"
        >
          ⏸ Pausar
        </button>
        <button
          onClick={handleReset}
          className="rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-surface-border"
        >
          ↺ Reiniciar
        </button>
        <button
          onClick={handleCancel}
          className="rounded-button border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-100"
        >
          ✕ Cancelar
        </button>
      </div>

      {toast && (
        <div className="mt-4 rounded-button border border-brand-100 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
          {toast}
        </div>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {levels.map((level, index) => {
          const isWarning = level.status === 'running' && !level.flipped && (
            (level.key === 'superior' && level.remaining <= 10 * 60 && level.remaining >= 8 * 60) ||
            (level.key !== 'superior' && level.remaining <= level.warningAt)
          );
          const cardClasses = `rounded-card border p-4 shadow-sm transition-all ${level.status === 'done' ? 'border-emerald-300 bg-emerald-50/80' : isWarning ? 'border-amber-400 bg-amber-50/90 animate-pulse' : level.status === 'paused' ? 'border-slate-300 bg-slate-50' : level.panelClass}`;
          const statusText = level.status === 'done' ? 'Listo' : level.status === 'paused' ? 'Pausado' : level.status === 'running' ? 'En progreso' : 'Esperando';

          return (
            <article key={level.key} className={cardClasses}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-800">{level.label}</p>
                  <p className={`mt-1 inline-flex rounded-button px-2 py-1 text-xs font-semibold ${level.badgeClass}`}>
                    {statusText}
                  </p>
                </div>
                <div className={`rounded-full ${level.accentClass} px-3 py-1 text-xs font-bold text-white`}>
                  {formatTime(level.remaining)}
                </div>
              </div>

              <div className="mt-4 rounded-button border border-white/70 bg-white/80 p-3 text-sm text-slate-600">
                {isWarning ? (
                  <p className="font-semibold text-amber-700">{level.warningMessage}</p>
                ) : level.status === 'done' ? (
                  <p className="font-semibold text-emerald-700">{level.finalMessage}</p>
                ) : (
                  <p>Tiempo estimado de horneado y alertas automáticas para cada cambio de etapa.</p>
                )}
              </div>

              <button
                onClick={() => handleFlip(index)}
                disabled={level.flipped || level.status === 'done'}
                className={`mt-4 w-full rounded-button px-3 py-2.5 text-sm font-semibold transition ${level.flipped || level.status === 'done' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
              >
                {level.flipped || level.status === 'done' ? '✅ Bandeja Volteada' : '✅ Marcar Bandeja Volteada'}
              </button>
            </article>
          );
        })}
      </div>

      {allCompleted && (
        <div className="mt-5 rounded-card border border-emerald-300 bg-emerald-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-emerald-800">✅ Los 3 niveles terminaron</p>
              <p className="text-sm text-emerald-700">Registra la tanda en inventario para sumar la producción al stock.</p>
            </div>
            <button
              onClick={handleRegisterInventory}
              disabled={!onRegisterInventory}
              className="rounded-button bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
            >
              📦 Registrar Tanda en Inventario
            </button>
          </div>
        </div>
      )}

      {activeBatch && (
        <div className="mt-3 rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-xs text-slate-500">
          Tanda activa vinculada: <span className="font-semibold text-slate-700">{activeBatch.recetaId?.nombre || 'Sin nombre'}</span>
        </div>
      )}
    </section>
  );
}
