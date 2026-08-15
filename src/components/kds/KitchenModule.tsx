import React, { useState, useEffect } from 'react';
import { 
  UtensilsCrossed, 
  Clock, 
  CheckCircle2, 
  Flame, 
  Play, 
  Bike, 
  Bell, 
  Printer, 
  Volume2, 
  AlertTriangle,
  ShoppingBag,
  MapPin,
  Check,
  ShieldAlert
} from 'lucide-react';
import { Order, OrderStatus, Branch } from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';

interface KitchenModuleProps {
  branch: Branch;
  orders: Order[];
  onOrderStatusUpdate: (orderId: string, status: OrderStatus) => void;
  onOpenTicket: (order: Order) => void;
}

export const KitchenModule: React.FC<KitchenModuleProps> = ({
  branch,
  orders,
  onOrderStatusUpdate,
  onOpenTicket,
}) => {
  // Filter tabs: 'active' | 'pendiente' | 'en_cocina' | 'listo' | 'completed'
  const [filterTab, setFilterTab] = useState<'active' | 'pendiente' | 'en_cocina' | 'listo' | 'completed'>('active');
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [checkedIngredients, setCheckedIngredients] = useState<{ [key: string]: boolean }>({});

  // Clock interval for live elapsed timers
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filter branch orders
  const branchOrders = orders.filter((o) => o.branchId === branch.id);

  const activeOrders = branchOrders.filter(
    (o) => o.status === 'pendiente' || o.status === 'en_cocina' || o.status === 'listo'
  );

  const displayedOrders = branchOrders.filter((o) => {
    if (filterTab === 'active') {
      return o.status === 'pendiente' || o.status === 'en_cocina' || o.status === 'listo';
    }
    if (filterTab === 'completed') {
      return o.status === 'en_ruta' || o.status === 'entregado';
    }
    return o.status === filterTab;
  });

  // Calculate elapsed time in mm:ss and delay severity
  const getElapsedInfo = (createdAt: string) => {
    const start = new Date(createdAt).getTime();
    const diffMs = Math.max(0, currentTime - start);
    const diffMins = Math.floor(diffMs / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);
    const formatted = `${diffMins.toString().padStart(2, '0')}:${diffSecs.toString().padStart(2, '0')}`;

    let severity: 'green' | 'yellow' | 'red' = 'green';
    if (diffMins >= 15) {
      severity = 'red';
    } else if (diffMins >= 8) {
      severity = 'yellow';
    }

    return { diffMins, formatted, severity };
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    soundManager.playStatusTone();
    try {
      await api.updateOrderStatus(orderId, nextStatus);
      onOrderStatusUpdate(orderId, nextStatus);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleCheck = (id: string) => {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div id="kitchen-module-container" className="max-w-7xl mx-auto space-y-4">
      
      {/* KDS Header & Live Counters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-800">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              Pantalla de Cocina (KDS) & Preparación
              <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
                {branch.name}
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Sincronización en vivo • Cronómetros por comanda con código de demora
            </p>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          <button
            onClick={() => setFilterTab('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              filterTab === 'active'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <span>Activas ({activeOrders.length})</span>
          </button>

          <button
            onClick={() => setFilterTab('pendiente')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              filterTab === 'pendiente'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <span>Nuevas ({branchOrders.filter((o) => o.status === 'pendiente').length})</span>
          </button>

          <button
            onClick={() => setFilterTab('en_cocina')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              filterTab === 'en_cocina'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <span>En Mesa ({branchOrders.filter((o) => o.status === 'en_cocina').length})</span>
          </button>

          <button
            onClick={() => setFilterTab('listo')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              filterTab === 'listo'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <span>Listas ({branchOrders.filter((o) => o.status === 'listo').length})</span>
          </button>

          <button
            onClick={() => setFilterTab('completed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              filterTab === 'completed'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <span>Historial Despachadas</span>
          </button>
        </div>

      </div>

      {/* Grid of Kitchen Orders / Cards */}
      {displayedOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center text-slate-400 space-y-3 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-3xl">
            ✨
          </div>
          <h4 className="text-sm font-bold text-slate-700">¡Cocina al Día!</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No hay comandas pendientes en este momento. Las nuevas órdenes del mostrador POS aparecerán aquí con alerta sonora.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayedOrders.map((order) => {
            const elapsed = getElapsedInfo(order.createdAt);
            const isDelivery = order.deliveryType === 'domicilio';
            const isTakeaway = order.deliveryType === 'para_llevar';

            // Collect all allergies for this order
            const itemAllergies = order.items.flatMap((it) => it.allergies || []);
            const allOrderAllergies = [...(order.allergies || []), ...itemAllergies].filter(
              (v, i, a) => a.indexOf(v) === i
            );
            const hasAllergies = allOrderAllergies.length > 0;

            // Severity styling
            const timerColor =
              elapsed.severity === 'red'
                ? 'bg-rose-50 border-rose-300 text-rose-800 animate-pulse'
                : elapsed.severity === 'yellow'
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-emerald-50 border-emerald-300 text-emerald-800';

            const cardBorder =
              hasAllergies
                ? 'border-rose-400 ring-2 ring-rose-400/40 bg-rose-50/10'
                : order.status === 'pendiente'
                ? 'border-rose-300 ring-1 ring-rose-300'
                : order.status === 'en_cocina'
                ? 'border-amber-300'
                : order.status === 'listo'
                ? 'border-emerald-300'
                : 'border-slate-200';

            return (
              <div
                key={order.id}
                id={`kds-card-${order.folio}`}
                className={`bg-white border ${cardBorder} rounded-xl p-4 shadow-sm flex flex-col justify-between space-y-3 transition-all hover:shadow`}
              >
                {/* Allergy Emergency Banner */}
                {hasAllergies && (
                  <div className="bg-rose-600 text-white px-3 py-1.5 rounded-lg flex items-center justify-between shadow-xs animate-pulse">
                    <div className="flex items-center gap-1.5 font-black text-xs uppercase tracking-wider">
                      <ShieldAlert className="w-4 h-4" />
                      <span>¡ALERTA DE ALERGIAS!</span>
                    </div>
                    <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded">
                      {allOrderAllergies.join(', ')}
                    </span>
                  </div>
                )}

                {/* Card Header: Folio, Elapsed Timer, Order Type */}
                <div className="space-y-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-slate-800 font-mono tracking-wide">
                        {order.folio}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                          isDelivery
                            ? 'bg-orange-50 border-orange-200 text-orange-800'
                            : isTakeaway
                            ? 'bg-purple-50 border-purple-200 text-purple-800'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        }`}
                      >
                        {isDelivery ? '🛵 Domicilio' : isTakeaway ? '🛍️ Para Llevar' : `🍽️ Mesa #${order.tableNumber || '1'}`}
                      </span>
                    </div>

                    {/* Timer Badge */}
                    <div
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border shadow-xs ${timerColor}`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{elapsed.formatted}</span>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {order.customer.name}
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {/* Card Items List: Interactive Check-off for Kitchen */}
                <div className="space-y-2.5 flex-1">
                  {order.items.map((item, itIdx) => {
                    const itemCheckKey = `${order.id}-it-${itIdx}`;
                    const isItemDone = checkedIngredients[itemCheckKey];

                    return (
                      <div
                        key={item.id || itIdx}
                        className={`p-2.5 rounded-lg border transition-all ${
                          isItemDone
                            ? 'bg-slate-50 border-slate-200 opacity-60'
                            : 'bg-slate-50/70 border-slate-200'
                        }`}
                      >
                        <div
                          onClick={() => toggleCheck(itemCheckKey)}
                          className="flex items-start justify-between cursor-pointer"
                        >
                          <div className="flex items-start gap-2">
                            <div
                              className={`w-5 h-5 rounded flex items-center justify-center mt-0.5 shrink-0 border ${
                                isItemDone
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-white border-slate-300 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>

                            <div>
                              <span className={`text-xs font-bold text-slate-800 ${isItemDone ? 'line-through text-slate-400' : ''}`}>
                                {item.quantity}x {item.name}
                              </span>
                              {item.details && (
                                <p className="text-[11px] text-amber-900 mt-1 leading-relaxed bg-amber-50 p-1.5 rounded border border-amber-200">
                                  {item.details}
                                </p>
                              )}
                              {item.allergies && item.allergies.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {item.allergies.map((alg) => (
                                    <span
                                      key={alg}
                                      className="bg-rose-100 text-rose-900 font-bold px-1.5 py-0.5 rounded text-[10px] border border-rose-300 flex items-center gap-0.5"
                                    >
                                      ⚠️ {alg}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {item.allergyNotes && (
                                <p className="text-[10px] text-rose-700 italic mt-0.5">
                                  Nota: {item.allergyNotes}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Special Allergy Notes */}
                  {order.allergyNotes && (
                    <div className="bg-rose-100/90 border border-rose-300 p-2.5 rounded-lg text-xs text-rose-950 flex items-start gap-2 shadow-xs">
                      <ShieldAlert className="w-4 h-4 shrink-0 text-rose-700 mt-0.5" />
                      <div>
                        <span className="font-black text-rose-900">PROTOCOLO DE INOCUIDAD:</span> {order.allergyNotes}
                      </div>
                    </div>
                  )}

                  {/* Special Kitchen Notes */}
                  {order.notes && (
                    <div className="bg-amber-50 border border-amber-200 p-2 rounded-lg text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                      <div>
                        <span className="font-bold">Nota Especial:</span> {order.notes}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Actions / Workflow Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => onOpenTicket(order)}
                    title="Imprimir comanda"
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  {order.status === 'pendiente' && (
                    <button
                      onClick={() => handleStatusChange(order.id, 'en_cocina')}
                      className="flex-1 py-2 rounded-lg text-xs font-bold text-slate-900 bg-amber-400 hover:bg-amber-300 shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Iniciar Preparación</span>
                    </button>
                  )}

                  {order.status === 'en_cocina' && (
                    <button
                      onClick={() => handleStatusChange(order.id, 'listo')}
                      className="flex-1 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Marcar Lista en Mostrador</span>
                    </button>
                  )}

                  {order.status === 'listo' && (
                    <button
                      onClick={() => handleStatusChange(order.id, isDelivery ? 'en_ruta' : 'entregado')}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold text-white shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isDelivery
                          ? 'bg-blue-600 hover:bg-blue-700'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {isDelivery ? (
                        <>
                          <Bike className="w-4 h-4" />
                          <span>Despachar a Reparto</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Entregar a Cliente</span>
                        </>
                      )}
                    </button>
                  )}

                  {order.status === 'en_ruta' && (
                    <button
                      onClick={() => handleStatusChange(order.id, 'entregado')}
                      className="flex-1 py-2 rounded-lg text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Confirmar Entrega</span>
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
