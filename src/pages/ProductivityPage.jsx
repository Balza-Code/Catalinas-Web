import React, { useMemo, useState, useEffect } from 'react';
import useOrders from '../hooks/useOrders';

const initialColumns = [
  { id: 'todo', title: 'Por Hacer', accent: 'border-slate-300 bg-slate-50' },
  { id: 'doing', title: 'En Proceso', accent: 'border-brand-300 bg-brand-50/60' },
  { id: 'done', title: 'Completado', accent: 'border-emerald-300 bg-emerald-50/60' },
];

const initialCards = [
  { id: 1, text: 'Comprar azúcar y harina para la siguiente tanda', column: 'todo' },
  { id: 2, text: 'Revisar mantenimiento del horno y limpieza de bandejas', column: 'doing' },
  { id: 3, text: 'Meta de producción: 500 paquetes esta semana', column: 'done' },
];

function ProductivityPage() {
  const { orders = [] } = useOrders();
  const [cards, setCards] = useState(initialCards);
  const [draft, setDraft] = useState('');
  const [selectedColumn, setSelectedColumn] = useState('todo');

  // Configuración de Metas persistente en localStorage
  const [targetGoal, setTargetGoal] = useState(() => {
    try {
      const saved = localStorage.getItem('catalinas_target_goal');
      return saved !== null ? Math.max(1, Number(saved)) : 500;
    } catch {
      return 500;
    }
  });

  const [daysRemaining, setDaysRemaining] = useState(() => {
    try {
      const saved = localStorage.getItem('catalinas_days_remaining');
      return saved !== null ? Math.max(1, Number(saved)) : 7;
    } catch {
      return 7;
    }
  });

  const [batchCapacity, setBatchCapacity] = useState(() => {
    try {
      const saved = localStorage.getItem('catalinas_batch_capacity');
      return saved !== null ? Math.max(1, Number(saved)) : 24;
    } catch {
      return 24;
    }
  });

  const [isEditingGoal, setIsEditingGoal] = useState(false);

  // Sincronización con localStorage
  useEffect(() => {
    try {
      localStorage.setItem('catalinas_target_goal', String(targetGoal));
    } catch (e) {
      console.warn('Could not save targetGoal to localStorage', e);
    }
  }, [targetGoal]);

  useEffect(() => {
    try {
      localStorage.setItem('catalinas_days_remaining', String(daysRemaining));
    } catch (e) {
      console.warn('Could not save daysRemaining to localStorage', e);
    }
  }, [daysRemaining]);

  useEffect(() => {
    try {
      localStorage.setItem('catalinas_batch_capacity', String(batchCapacity));
    } catch (e) {
      console.warn('Could not save batchCapacity to localStorage', e);
    }
  }, [batchCapacity]);

  // Producción real registrada en el sistema
  const producedUnits = useMemo(() => {
    return orders.reduce((sum, order) => {
      const status = order.estado;
      if (status === 'Entregado' || status === 'Pago Completado') {
        return sum + Number(order.items?.reduce((acc, item) => acc + Number(item.cantidad || 0), 0) || 0);
      }
      return sum;
    }, 0);
  }, [orders]);

  // Cálculos y Estimaciones en Tiempo Real
  const goalMetrics = useMemo(() => {
    const safeGoal = Math.max(1, Number(targetGoal) || 500);
    const safeDays = Math.max(1, Number(daysRemaining) || 7);
    const safeCapacity = Math.max(1, Number(batchCapacity) || 24);

    const progressPercent = Math.round((producedUnits / safeGoal) * 100);
    const remainingUnits = Math.max(0, safeGoal - producedUnits);

    const isGoalReached = producedUnits >= safeGoal;

    const dailyRequired = isGoalReached ? 0 : Math.ceil(remainingUnits / safeDays);
    const dailyBatches = isGoalReached ? 0 : Math.ceil(dailyRequired / safeCapacity);

    // Definición de estado dinámico
    let status = {
      title: 'En camino',
      description: 'Ritmo sostenible de producción diario.',
      colorClass: 'text-status-success',
      bgClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      badgeClass: 'bg-emerald-500 text-white',
      icon: '🟢'
    };

    if (isGoalReached) {
      status = {
        title: 'Meta Alcanzada',
        description: '¡Felicidades! Has superado el objetivo de producción.',
        colorClass: 'text-status-success',
        bgClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        badgeClass: 'bg-emerald-600 text-white',
        icon: '🟢'
      };
    } else if (dailyBatches > 4) {
      status = {
        title: 'Sobrecarga de Horno',
        description: `Se requieren ${dailyBatches} tandas/día (>4). Considera ampliar el plazo o ajustar la meta.`,
        colorClass: 'text-red-600',
        bgClass: 'bg-red-50 border-red-200 text-red-900',
        badgeClass: 'bg-red-500 text-white',
        icon: '🔴'
      };
    }

    return {
      safeGoal,
      safeDays,
      safeCapacity,
      progressPercent,
      remainingUnits,
      isGoalReached,
      dailyRequired,
      dailyBatches,
      status
    };
  }, [producedUnits, targetGoal, daysRemaining, batchCapacity]);

  const addCard = () => {
    if (!draft.trim()) return;
    setCards((prev) => [...prev, { id: Date.now(), text: draft.trim(), column: selectedColumn }]);
    setDraft('');
  };

  const moveCard = (id, column) => {
    setCards((prev) => prev.map((card) => (card.id === id ? { ...card, column } : card)));
  };

  return (
    <div className="min-h-screen bg-surface-bg px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="rounded-card border border-surface-border bg-surface-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">Productividad & Metas</p>
          <h1 className="mt-2 text-2xl font-black text-slate-900">Planificación semanal y seguimiento de producción</h1>
          <p className="mt-2 text-sm text-slate-500">Organiza tareas, ajusta metas en tiempo real y calcula la capacidad de horneado requerida.</p>
        </header>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Pizarra Kanban */}
          <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Pizarra semanal</h2>
                <p className="text-sm text-slate-500">Organiza tareas rápidas por prioridad y estado.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Añadir tarea o nota"
                  className="rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
                />
                <select
                  value={selectedColumn}
                  onChange={(event) => setSelectedColumn(event.target.value)}
                  className="rounded-button border border-surface-border bg-surface-bg px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
                >
                  <option value="todo">Por Hacer</option>
                  <option value="doing">En Proceso</option>
                  <option value="done">Completado</option>
                </select>
                <button
                  type="button"
                  onClick={addCard}
                  className="rounded-button bg-brand-500 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-600 transition-colors"
                >
                  Añadir
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {initialColumns.map((column) => (
                <div key={column.id} className={`rounded-card border p-3 ${column.accent}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800">{column.title}</h3>
                    <span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-semibold text-slate-600">
                      {cards.filter((card) => card.column === column.id).length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {cards.filter((card) => card.column === column.id).map((card) => (
                      <div key={card.id} className="rounded-button border border-surface-border bg-white/90 p-3 text-sm text-slate-700 shadow-sm">
                        <p>{card.text}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {initialColumns.map((target) => (
                            <button
                              key={target.id}
                              type="button"
                              onClick={() => moveCard(card.id, target.id)}
                              className="rounded-full border border-surface-border px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-surface-bg transition-colors"
                            >
                              {target.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tracker de Metas de Producción Dinámico */}
          <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Tracker de metas de producción</h2>
                  <p className="mt-1 text-sm text-slate-500">Configura tus objetivos y analiza la factibilidad de producción en tiempo real.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingGoal(!isEditingGoal)}
                  className={`rounded-button border px-3 py-1.5 text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    isEditingGoal
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-surface-border bg-surface-bg text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{isEditingGoal ? '✓ Listo' : '⚙️ Configurar'}</span>
                </button>
              </div>

              {/* Panel de Configuración de Metas (Editables por el usuario) */}
              {isEditingGoal && (
                <div className="mt-4 rounded-card border border-brand-200 bg-brand-50/50 p-4 space-y-4 text-sm animate-fadeIn">
                  <div className="flex items-center justify-between border-b border-brand-100 pb-2">
                    <span className="font-bold text-brand-900 text-xs uppercase tracking-wider">Ajustes de Producción</span>
                    <span className="text-[11px] text-brand-700">Cambios guardados automáticamente</span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {/* Meta Objetivo */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Meta Objetivo (paquetes)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={targetGoal}
                        onChange={(e) => setTargetGoal(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-full rounded-button border border-surface-border bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                      />
                    </div>

                    {/* Capacidad por Tanda */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Capacidad por Tanda (paquetes)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={batchCapacity}
                        onChange={(e) => setBatchCapacity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-full rounded-button border border-surface-border bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                      />
                    </div>
                  </div>

                  {/* Plazo / Período */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Plazo Restante (días)
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDaysRemaining(7)}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                            daysRemaining === 7
                              ? 'bg-brand-600 text-white border-brand-600'
                              : 'bg-white text-slate-600 border-surface-border hover:bg-slate-50'
                          }`}
                        >
                          Semanal (7d)
                        </button>
                        <button
                          type="button"
                          onClick={() => setDaysRemaining(30)}
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                            daysRemaining === 30
                              ? 'bg-brand-600 text-white border-brand-600'
                              : 'bg-white text-slate-600 border-surface-border hover:bg-slate-50'
                          }`}
                        >
                          Mensual (30d)
                        </button>
                      </div>
                    </div>
                    <input
                      type="number"
                      min="1"
                      value={daysRemaining}
                      onChange={(e) => setDaysRemaining(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full rounded-button border border-surface-border bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                </div>
              )}

              {/* Tarjeta Principal de Avance */}
              <div className="mt-4 rounded-card border border-surface-border bg-surface-bg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Meta ({goalMetrics.safeDays} {goalMetrics.safeDays === 1 ? 'día' : 'días'})
                    </p>
                    <p className="text-2xl font-black text-slate-900">{goalMetrics.safeGoal} paquetes</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Avance Real</p>
                    <p className="text-2xl font-black text-brand-600">{goalMetrics.progressPercent}%</p>
                  </div>
                </div>

                <div className="mt-4 h-3 overflow-hidden rounded-full bg-surface-border">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all duration-500"
                    style={{ width: `${Math.min(100, goalMetrics.progressPercent)}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
                  <span className="font-medium">Real: <strong className="text-slate-800">{producedUnits}</strong> paq</span>
                  <span className="font-medium">Faltan: <strong className="text-slate-800">{goalMetrics.remainingUnits}</strong> paq</span>
                </div>
              </div>

              {/* Cuadrícula de Métricas y Tandas Requeridas */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {/* Ritmo Sugerido y Tandas */}
                <div className="rounded-card border border-surface-border bg-surface-bg p-3.5 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Ritmo Sugerido</p>
                    <p className="mt-1 text-xl font-black text-slate-900">
                      {goalMetrics.dailyRequired} <span className="text-sm font-normal text-slate-600">paq/día</span>
                    </p>
                  </div>
                  <div className="mt-2 border-t border-surface-border pt-2">
                    <p className="text-xs font-semibold text-slate-700">
                      Horneado: <span className="font-bold text-brand-600">{goalMetrics.dailyBatches}</span> {goalMetrics.dailyBatches === 1 ? 'tanda' : 'tandas'}/día
                    </p>
                    <p className="text-[11px] text-slate-500">({goalMetrics.safeCapacity} paq por tanda)</p>
                  </div>
                </div>

                {/* Indicador de Estado Dinámico */}
                <div className={`rounded-card border p-3.5 flex flex-col justify-between transition-colors ${goalMetrics.status.bgClass}`}>
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-80">Estado Dinámico</p>
                      <span className="text-base">{goalMetrics.status.icon}</span>
                    </div>
                    <p className={`mt-1 text-lg font-black ${goalMetrics.status.colorClass}`}>
                      {goalMetrics.status.title}
                    </p>
                  </div>
                  <p className="mt-2 text-xs font-medium leading-snug opacity-90">
                    {goalMetrics.status.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default ProductivityPage;