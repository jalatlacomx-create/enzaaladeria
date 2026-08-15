import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  DollarSign, 
  CreditCard, 
  Smartphone, 
  Calendar, 
  TrendingUp, 
  Printer, 
  Download, 
  ShoppingBag, 
  Bike, 
  Clock, 
  CheckCircle2, 
  Percent,
  Receipt
} from 'lucide-react';
import { Order, Branch, Ingredient } from '../../types';

interface ReportsModuleProps {
  branch: Branch;
  orders: Order[];
  ingredients: Ingredient[];
  onOpenTicket: (order: Order) => void;
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  branch,
  orders,
  ingredients,
  onOpenTicket,
}) => {
  const [dateFilter, setDateFilter] = useState<'today' | 'all'>('today');

  const branchOrders = useMemo(() => {
    return orders.filter((o) => o.branchId === branch.id && o.status !== 'cancelado');
  }, [orders, branch.id]);

  // Totals calculations
  const totalSales = branchOrders.reduce((sum, o) => sum + o.total, 0);
  const totalOrdersCount = branchOrders.length;
  const avgTicket = totalOrdersCount > 0 ? Math.round(totalSales / totalOrdersCount) : 0;

  // Breakdown by payment method
  const cashTotal = branchOrders
    .filter((o) => o.payment.method === 'efectivo')
    .reduce((sum, o) => sum + o.total, 0);

  const speiTotal = branchOrders
    .filter((o) => o.payment.method === 'spei')
    .reduce((sum, o) => sum + o.total, 0);

  const cardTotal = branchOrders
    .filter((o) => o.payment.method === 'tarjeta')
    .reduce((sum, o) => sum + o.total, 0);

  // Breakdown by delivery type
  const deliveryOrdersCount = branchOrders.filter((o) => o.deliveryType === 'domicilio').length;
  const takeawayOrdersCount = branchOrders.filter((o) => o.deliveryType === 'para_llevar').length;
  const dineInOrdersCount = branchOrders.filter((o) => o.deliveryType === 'comer_aqui').length;

  const totalDeliveryFees = branchOrders.reduce((sum, o) => sum + o.deliveryFee, 0);

  // Print Cash Drawer Report
  const handlePrintDrawer = () => {
    window.print();
  };

  return (
    <div id="reports-module-container" className="max-w-7xl mx-auto space-y-4">
      
      {/* Top Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-100 border border-teal-200 flex items-center justify-center text-teal-700">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              Corte de Caja & Reportes de Ventas
              <span className="text-xs px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-700 font-semibold">
                {branch.name}
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Desglose de ingresos por método de pago, ticket promedio y balance del turno
            </p>
          </div>
        </div>

        <button
          onClick={handlePrintDrawer}
          className="px-3.5 py-2 rounded-lg text-xs font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir Corte de Turno</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Sales */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Ventas Totales</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-800 font-mono">
            ${totalSales.toLocaleString('es-MX')} <span className="text-xs text-emerald-700 font-bold">MXN</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            {totalOrdersCount} órdenes completadas
          </div>
        </div>

        {/* Cash Total */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Efectivo en Caja</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 font-mono">
            ${cashTotal.toLocaleString('es-MX')} <span className="text-xs font-normal">MXN</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Disponible para arqueo de caja
          </div>
        </div>

        {/* Electronic (SPEI + Card) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">SPEI & Tarjetas</span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-700 font-mono">
            ${(speiTotal + cardTotal).toLocaleString('es-MX')} <span className="text-xs font-normal">MXN</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            SPEI: ${speiTotal} • Terminal: ${cardTotal}
          </div>
        </div>

        {/* Avg Ticket */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Ticket Promedio</span>
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-700 font-mono">
            ${avgTicket} <span className="text-xs font-normal">MXN</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Por comanda despachada
          </div>
        </div>

      </div>

      {/* Breakdown Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Payment Breakdown Card (Col 6) */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
            Desglose Financiero por Método de Pago
          </h3>

          <div className="space-y-3">
            {/* Efectivo */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  $
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Efectivo Físico</div>
                  <div className="text-[10px] text-slate-500">
                    {totalSales > 0 ? Math.round((cashTotal / totalSales) * 100) : 0}% de las ventas
                  </div>
                </div>
              </div>
              <span className="text-sm font-mono font-bold text-emerald-700">
                ${cashTotal} MXN
              </span>
            </div>

            {/* SPEI */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Transferencias SPEI</div>
                  <div className="text-[10px] text-slate-500">
                    {totalSales > 0 ? Math.round((speiTotal / totalSales) * 100) : 0}% de las ventas
                  </div>
                </div>
              </div>
              <span className="text-sm font-mono font-bold text-blue-700">
                ${speiTotal} MXN
              </span>
            </div>

            {/* Tarjeta */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Tarjeta Débito / Crédito</div>
                  <div className="text-[10px] text-slate-500">
                    {totalSales > 0 ? Math.round((cardTotal / totalSales) * 100) : 0}% de las ventas
                  </div>
                </div>
              </div>
              <span className="text-sm font-mono font-bold text-purple-700">
                ${cardTotal} MXN
              </span>
            </div>
          </div>
        </div>

        {/* Order Types Breakdown (Col 6) */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
            Distribución por Canal de Entrega
          </h3>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center space-y-1">
              <Bike className="w-5 h-5 text-orange-600 mx-auto" />
              <div className="text-base font-black text-slate-800 font-mono">{deliveryOrdersCount}</div>
              <div className="text-[10px] text-slate-500">A Domicilio</div>
              <div className="text-[10px] text-orange-700 font-mono font-medium">+${totalDeliveryFees} fletes</div>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center space-y-1">
              <ShoppingBag className="w-5 h-5 text-purple-600 mx-auto" />
              <div className="text-base font-black text-slate-800 font-mono">{takeawayOrdersCount}</div>
              <div className="text-[10px] text-slate-500">Para Llevar</div>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center space-y-1">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto" />
              <div className="text-base font-black text-slate-800 font-mono">{dineInOrdersCount}</div>
              <div className="text-[10px] text-slate-500">En Mesa</div>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1">
            <span className="font-bold text-slate-800 block">Resumen Operativo {branch.code}:</span>
            <p className="text-[11px] text-slate-500">
              Tiempo promedio de preparación en cocina: <span className="text-emerald-700 font-bold">11.4 min</span>.
              Tiempo promedio de entrega a domicilio: <span className="text-blue-700 font-bold">22.8 min</span>.
            </p>
          </div>
        </div>

      </div>

      {/* Orders History Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
          Historial de Comandas del Turno ({branchOrders.length})
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="py-2 px-3">Folio</th>
                <th className="py-2 px-3">Hora</th>
                <th className="py-2 px-3">Cliente</th>
                <th className="py-2 px-3">Tipo</th>
                <th className="py-2 px-3">Método</th>
                <th className="py-2 px-3">Total</th>
                <th className="py-2 px-3">Estado</th>
                <th className="py-2 px-3 text-right">Ticket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {branchOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{ord.folio}</td>
                  <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                    {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{ord.customer.name}</td>
                  <td className="py-2.5 px-3 text-slate-500 uppercase text-[10px]">
                    {ord.deliveryType}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 uppercase text-[10px] font-mono">
                    {ord.payment.method}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">${ord.total}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 border border-slate-200 text-slate-700">
                      {ord.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => onOpenTicket(ord)}
                      className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                      title="Ver e Imprimir Ticket"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
