import React, { useState, useMemo } from 'react';
import { 
  Boxes, 
  AlertTriangle, 
  CheckCircle2, 
  Search, 
  Plus, 
  Minus, 
  RefreshCw, 
  SlidersHorizontal, 
  ShieldAlert, 
  TrendingDown, 
  ArrowUpRight, 
  PackageCheck,
  Power
} from 'lucide-react';
import { Branch, Ingredient } from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';

interface StockAlertsModuleProps {
  branch: Branch;
  ingredients: Ingredient[];
  setIngredients: React.Dispatch<React.SetStateAction<Ingredient[]>>;
}

export const StockAlertsModule: React.FC<StockAlertsModuleProps> = ({
  branch,
  ingredients,
  setIngredients,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'low' | 'healthy'>('all');
  const [selectedIngredient, setSelectedIngredient] = useState<Ingredient | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(1000);
  const [isUpdating, setIsUpdating] = useState(false);

  // Categories list
  const categories = [
    { id: 'all', label: 'Todos los Insumos' },
    { id: 'base', label: '🥬 Bases y Hojas' },
    { id: 'protein', label: '🍗 Proteínas & Quesos' },
    { id: 'standard', label: '🥗 Crunch & Semillas' },
    { id: 'premium', label: '🥑 Toppings Premium' },
    { id: 'dressing', label: '🥣 Aderezos de la Casa' },
    { id: 'drink', label: '🥤 Bebidas Naturales' },
    { id: 'dessert', label: '🍰 Postres Saludables' },
  ];

  // Filtered ingredients
  const filteredIngredients = useMemo(() => {
    return ingredients.filter((ing) => {
      // Category filter
      if (selectedCategory !== 'all' && ing.category !== selectedCategory) {
        return false;
      }
      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (!ing.name.toLowerCase().includes(q)) return false;
      }
      // Severity filter
      const isCritical = ing.stock <= ing.minStock;
      const isLow = ing.stock > ing.minStock && ing.stock <= ing.minStock * 1.5;
      const isHealthy = ing.stock > ing.minStock * 1.5;

      if (filterSeverity === 'critical' && !isCritical) return false;
      if (filterSeverity === 'low' && !isLow) return false;
      if (filterSeverity === 'healthy' && !isHealthy) return false;

      return true;
    });
  }, [ingredients, selectedCategory, searchTerm, filterSeverity]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = ingredients.length;
    const critical = ingredients.filter((i) => i.stock <= i.minStock).length;
    const low = ingredients.filter((i) => i.stock > i.minStock && i.stock <= i.minStock * 1.5).length;
    const healthy = total - critical - low;
    const healthPercentage = total > 0 ? Math.round((healthy / total) * 100) : 100;
    return { total, critical, low, healthy, healthPercentage };
  }, [ingredients]);

  // Adjust stock in real-time
  const handleAdjustStock = async (ingId: string, delta: number, reason: string) => {
    setIsUpdating(true);
    try {
      const updated = await api.adjustStock(ingId, delta, undefined, reason);
      setIngredients((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      soundManager.playSuccessTone();
    } catch (err) {
      console.error('Error adjusting stock:', err);
      // Fallback local update
      setIngredients((prev) =>
        prev.map((i) => (i.id === ingId ? { ...i, stock: Math.max(0, i.stock + delta) } : i))
      );
    } finally {
      setIsUpdating(false);
    }
  };

  // Toggle availability in menu
  const handleToggleAvailability = async (ing: Ingredient) => {
    try {
      const updated = await api.updateIngredient(ing.id, { isAvailable: !ing.isAvailable });
      setIngredients((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      soundManager.playStatusTone();
    } catch (err) {
      console.error('Error toggling ingredient:', err);
    }
  };

  // Set explicit physical count
  const handleSetExactStock = async (ingId: string, exactValue: number) => {
    setIsUpdating(true);
    try {
      const updated = await api.adjustStock(ingId, undefined, exactValue, 'Ajuste de inventario físico');
      setIngredients((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      soundManager.playSuccessTone();
      setSelectedIngredient(null);
    } catch (err) {
      console.error('Error setting exact stock:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div id="alerta-stock-module" className="flex flex-col h-full space-y-3 overflow-y-auto">
      
      {/* Header with Title and Branch info */}
      <div className="bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-base">
            4
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 leading-tight">
                Pág 4: Alerta de Insumos y Stock en Tiempo Real
              </h2>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                Auto-Deducción Activa
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Descuento automático por gramaje en cada comanda generada • Sucursal {branch.name}
            </p>
          </div>
        </div>

        {/* Live sync pulse */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-slate-700">Stock Sincronizado en Vivo</span>
        </div>
      </div>

      {/* Top 4 Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        
        {/* Critical Alerts Card */}
        <div 
          onClick={() => setFilterSeverity(filterSeverity === 'critical' ? 'all' : 'critical')}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            filterSeverity === 'critical'
              ? 'bg-rose-100 border-rose-400 ring-2 ring-rose-400'
              : 'bg-rose-50 border-rose-200 hover:bg-rose-100/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">
              Stock Crítico (≤ Mínimo)
            </span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-900 font-mono">{metrics.critical}</span>
            <span className="text-xs text-rose-700 font-medium">insumos urgentes</span>
          </div>
        </div>

        {/* Low Stock Card */}
        <div 
          onClick={() => setFilterSeverity(filterSeverity === 'low' ? 'all' : 'low')}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            filterSeverity === 'low'
              ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-400'
              : 'bg-amber-50 border-amber-200 hover:bg-amber-100/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
              Por Agotarse (Próximo)
            </span>
            <TrendingDown className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-900 font-mono">{metrics.low}</span>
            <span className="text-xs text-amber-700 font-medium">insumos en alerta</span>
          </div>
        </div>

        {/* Healthy Stock Card */}
        <div 
          onClick={() => setFilterSeverity(filterSeverity === 'healthy' ? 'all' : 'healthy')}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            filterSeverity === 'healthy'
              ? 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-400'
              : 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
              Nivel Óptimo
            </span>
            <PackageCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-900 font-mono">{metrics.healthy}</span>
            <span className="text-xs text-emerald-700 font-medium">abastecidos</span>
          </div>
        </div>

        {/* Global Inventory Health Card */}
        <div className="p-3 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              Salud del Catálogo
            </span>
            <span className="text-xs font-bold text-emerald-700 font-mono">{metrics.healthPercentage}%</span>
          </div>
          <div className="mt-2 w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
            <div
              style={{ width: `${(metrics.healthy / metrics.total) * 100}%` }}
              className="bg-emerald-500 h-full"
              title="Saludable"
            />
            <div
              style={{ width: `${(metrics.low / metrics.total) * 100}%` }}
              className="bg-amber-400 h-full"
              title="Por agotarse"
            />
            <div
              style={{ width: `${(metrics.critical / metrics.total) * 100}%` }}
              className="bg-rose-500 h-full"
              title="Crítico"
            />
          </div>
          <div className="mt-1 text-[10px] text-slate-400 text-right">
            Total {metrics.total} insumos en carta
          </div>
        </div>

      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
        
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar insumo (ej. Quesillo, Pollo, Aderezo César, Espinaca)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
          />
        </div>

        {/* Category Selector Pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 text-xs">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stock Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex-1 flex flex-col min-h-0">
        <div className="overflow-x-auto overflow-y-auto flex-1 max-h-[calc(100vh-280px)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 sticky top-0 z-10 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3">Insumo / Materia Prima</th>
                <th className="py-2.5 px-3">Categoría</th>
                <th className="py-2.5 px-3 text-right">Stock Actual</th>
                <th className="py-2.5 px-3 text-right">Mínimo</th>
                <th className="py-2.5 px-3 text-center">Porción x Pedido</th>
                <th className="py-2.5 px-3 text-center">Disponible</th>
                <th className="py-2.5 px-3 text-center">Acciones Rápidas (+ / -)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {filteredIngredients.map((ing) => {
                const isCritical = ing.stock <= ing.minStock;
                const isLow = ing.stock > ing.minStock && ing.stock <= ing.minStock * 1.5;
                const percent = Math.min(100, Math.round((ing.stock / (ing.minStock * 2)) * 100));

                return (
                  <tr 
                    key={ing.id} 
                    className={`hover:bg-slate-50 transition-colors ${
                      isCritical ? 'bg-rose-50/40' : isLow ? 'bg-amber-50/30' : ''
                    }`}
                  >
                    {/* Status Badge */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {isCritical ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 animate-pulse">
                          <ShieldAlert className="w-3 h-3 text-rose-600" />
                          CRÍTICO
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          BAJO
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ÓPTIMO
                        </span>
                      )}
                    </td>

                    {/* Name & Emoji */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{ing.emoji || '🥗'}</span>
                        <div>
                          <p className="font-bold text-slate-900 leading-tight">{ing.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            Costo: ${(ing.costPerUnit * ing.portionSize).toFixed(2)} / porción
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3">
                      <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold capitalize">
                        {ing.category}
                      </span>
                    </td>

                    {/* Current Stock */}
                    <td className="py-2.5 px-3 text-right font-mono">
                      <div className="flex flex-col items-end">
                        <span className={`font-bold text-sm ${isCritical ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-emerald-700'}`}>
                          {ing.stock.toLocaleString('es-MX')} {ing.stockUnit}
                        </span>
                        <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-0.5">
                          <div
                            style={{ width: `${percent}%` }}
                            className={`h-full ${isCritical ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Min Stock */}
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500 text-xs">
                      {ing.minStock.toLocaleString('es-MX')} {ing.stockUnit}
                    </td>

                    {/* Portion Size */}
                    <td className="py-2.5 px-3 text-center font-mono text-slate-700 text-xs">
                      {ing.portionSize} {ing.stockUnit}
                    </td>

                    {/* Availability Switch */}
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => handleToggleAvailability(ing)}
                        className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                          ing.isAvailable
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                        }`}
                        title="Habilitar o deshabilitar en menú POS"
                      >
                        {ing.isAvailable ? 'En Menú' : 'Agotado'}
                      </button>
                    </td>

                    {/* Quick Adjust Buttons */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleAdjustStock(ing.id, -(ing.portionSize * 2), 'Merma o corrección')}
                          className="p-1 bg-slate-100 hover:bg-rose-100 hover:text-rose-700 text-slate-600 rounded transition-colors"
                          title="Restar merma"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleAdjustStock(ing.id, ing.stockUnit === 'pza' ? 10 : 500, 'Reabastecimiento rápido')}
                          className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded font-bold text-[10px] border border-emerald-200 transition-colors"
                          title="Reabastecer"
                        >
                          +{ing.stockUnit === 'pza' ? '10' : '500g'}
                        </button>

                        <button
                          onClick={() => handleAdjustStock(ing.id, ing.stockUnit === 'pza' ? 25 : 1000, 'Reabastecimiento mayor')}
                          className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-bold text-[10px] shadow transition-colors"
                          title="Reabastecer 1kg o lote"
                        >
                          +{ing.stockUnit === 'pza' ? '25' : '1kg'}
                        </button>

                        <button
                          onClick={() => setSelectedIngredient(ing)}
                          className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors text-[10px] font-semibold"
                          title="Ajustar conteo exacto de inventario físico"
                        >
                          Fijar
                        </button>
                      </div>
                    </td>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal to Set Exact Stock Value */}
      {selectedIngredient && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xl max-w-sm w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <span>{selectedIngredient.emoji}</span>
                <span>Fijar Inventario Físico</span>
              </h3>
              <button
                onClick={() => setSelectedIngredient(null)}
                className="text-slate-400 hover:text-slate-700 text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Insumo: <span className="font-bold text-slate-900">{selectedIngredient.name}</span>
            </p>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Cantidad Contada en Inventario ({selectedIngredient.stockUnit})
              </label>
              <input
                type="number"
                defaultValue={selectedIngredient.stock}
                id="exact-stock-input"
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-base font-mono font-bold text-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedIngredient(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const input = document.getElementById('exact-stock-input') as HTMLInputElement;
                  const val = Number(input?.value || 0);
                  handleSetExactStock(selectedIngredient.id, val);
                }}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow"
              >
                Guardar Conteo
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
