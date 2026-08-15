import React, { useState, useMemo } from 'react';
import { 
  Boxes, 
  Search, 
  AlertTriangle, 
  Plus, 
  Minus, 
  Check, 
  X, 
  SlidersHorizontal, 
  RefreshCw, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  Sparkles,
  Layers,
  Scale
} from 'lucide-react';
import { Ingredient, Branch } from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';

interface InventoryModuleProps {
  branch: Branch;
  ingredients: Ingredient[];
  setIngredients: React.Dispatch<React.SetStateAction<Ingredient[]>>;
}

export const InventoryModule: React.FC<InventoryModuleProps> = ({
  branch,
  ingredients,
  setIngredients,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  // Quick adjust modal
  const [selectedIngredient, setSelectedIngredient] = useState<Ingredient | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<string>('500');
  const [adjustReason, setAdjustReason] = useState('Compra a proveedor local Oaxaca');
  const [isAdjusting, setIsAdjusting] = useState(false);

  // Filtered ingredients
  const filteredIngredients = useMemo(() => {
    return ingredients.filter((ing) => {
      const matchSearch = ing.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCategory = categoryFilter === 'all' || ing.category === categoryFilter;
      const matchLowStock = onlyLowStock ? ing.stock <= ing.minStock : true;
      return matchSearch && matchCategory && matchLowStock;
    });
  }, [ingredients, searchTerm, categoryFilter, onlyLowStock]);

  // Counts
  const lowStockCount = ingredients.filter((i) => i.stock <= i.minStock).length;
  const totalItemsCount = ingredients.length;
  const totalStockValue = ingredients.reduce((acc, curr) => acc + curr.stock * curr.costPerUnit, 0);

  // Toggle availability in POS in real-time
  const handleToggleAvailability = async (ing: Ingredient) => {
    const nextVal = !ing.isAvailable;
    soundManager.playStatusTone();
    try {
      const updated = await api.updateIngredient(ing.id, { isAvailable: nextVal });
      setIngredients((prev) => prev.map((i) => (i.id === ing.id ? updated : i)));
    } catch (e) {
      console.error(e);
    }
  };

  // Perform manual stock adjustment
  const handleApplyAdjustment = async (delta: number) => {
    if (!selectedIngredient) return;
    setIsAdjusting(true);
    try {
      const updated = await api.adjustStock(
        selectedIngredient.id,
        delta,
        undefined,
        adjustReason
      );
      setIngredients((prev) =>
        prev.map((i) => (i.id === selectedIngredient.id ? updated : i))
      );
      soundManager.playSuccessTone();
      setSelectedIngredient(null);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAdjusting(false);
    }
  };

  return (
    <div id="inventory-module-container" className="max-w-7xl mx-auto space-y-4">
      
      {/* Top Header & KPI Stats */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 border border-purple-200 flex items-center justify-center text-purple-700">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                Control de Insumos & ERP de Inventario
                <span className="text-xs px-2 py-0.5 rounded-md bg-purple-50 border border-purple-200 text-purple-700 font-semibold">
                  Deducción Automática en Gramos
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Gramajes por porción • Alertas de stock crítico • Disponibilidad en mostrador en vivo
              </p>
            </div>
          </div>

          {/* Quick Metrics Badges */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs">
              <span className="text-slate-400 text-[10px] block uppercase font-bold">Total Insumos</span>
              <span className="font-mono font-bold text-slate-800">{totalItemsCount} ítems</span>
            </div>

            <div className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs">
              <span className="text-slate-400 text-[10px] block uppercase font-bold">Valor Estimado</span>
              <span className="font-mono font-bold text-emerald-700">
                ${totalStockValue.toLocaleString('es-MX', { maximumFractionDigits: 0 })} MXN
              </span>
            </div>

            <button
              onClick={() => setOnlyLowStock(!onlyLowStock)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                onlyLowStock
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                  : lowStockCount > 0
                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{lowStockCount} en Stock Crítico</span>
            </button>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          {/* Search */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar insumo por nombre (ej. Pollo, Aguacate, Quinoa, Aderezo)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-purple-500 focus:bg-white rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
            {[
              { key: 'all', label: 'Todos' },
              { key: 'base', label: 'Bases' },
              { key: 'protein', label: 'Proteínas' },
              { key: 'standard', label: 'Toppings' },
              { key: 'premium', label: 'Premium' },
              { key: 'dressing', label: 'Aderezos' },
              { key: 'drink', label: 'Bebidas' },
            ].map((cat) => (
              <button
                key={cat.key}
                onClick={() => setCategoryFilter(cat.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                  categoryFilter === cat.key
                    ? 'bg-purple-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Inventory Table / Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            
            {/* Table Header */}
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Insumo / Ingrediente</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Porción Receta</th>
                <th className="px-4 py-3">Stock Actual</th>
                <th className="px-4 py-3">Estado Nivel</th>
                <th className="px-4 py-3 text-center">Disponible en POS</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredIngredients.map((ing) => {
                const isLow = ing.stock <= ing.minStock;
                const percent = Math.min(100, Math.round((ing.stock / (ing.minStock * 3)) * 100));

                return (
                  <tr
                    key={ing.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      !ing.isAvailable ? 'opacity-60 bg-slate-50/50' : ''
                    }`}
                  >
                    {/* Name & Emoji */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{ing.emoji || '🥗'}</span>
                        <div>
                          <div className="font-bold text-slate-800 text-xs">{ing.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            Costo: ${ing.costPerUnit}/{ing.stockUnit} • Extra: +${ing.extraPrice}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] uppercase font-semibold border border-slate-200">
                        {ing.category}
                      </span>
                    </td>

                    {/* Portion */}
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {ing.portionSize} {ing.stockUnit} / comanda
                    </td>

                    {/* Current Stock */}
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-sm text-slate-800">
                        {ing.stock.toLocaleString('es-MX')} <span className="text-xs text-slate-500 font-normal">{ing.stockUnit}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Mínimo: {ing.minStock} {ing.stockUnit}
                      </div>
                    </td>

                    {/* Level Bar */}
                    <td className="px-4 py-3">
                      <div className="w-28 space-y-1">
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isLow
                                ? 'bg-rose-500 animate-pulse'
                                : percent < 40
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] font-mono">
                          <span className={isLow ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                            {isLow ? '⚠️ Stock Bajo' : 'Óptimo'}
                          </span>
                          <span className="text-slate-400">{percent}%</span>
                        </div>
                      </div>
                    </td>

                    {/* POS Available Toggle */}
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleAvailability(ing)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                          ing.isAvailable
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-rose-50 border-rose-200 text-rose-700'
                        }`}
                      >
                        {ing.isAvailable ? '✓ Disponible' : '✕ Agotado'}
                      </button>
                    </td>

                    {/* Quick Adjust Button */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedIngredient(ing)}
                        className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors"
                      >
                        Ajustar Stock
                      </button>
                    </td>

                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {selectedIngredient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-xl p-5 shadow-xl space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{selectedIngredient.emoji || '📦'}</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Ajuste Manual de Inventario</h3>
                  <span className="text-xs text-purple-700 font-semibold">{selectedIngredient.name}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedIngredient(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Stock Actual en Almacén:</span>
                <span className="font-mono font-bold text-slate-800">
                  {selectedIngredient.stock} {selectedIngredient.stockUnit}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Stock Mínimo de Alerta:</span>
                <span className="font-mono text-amber-700 font-medium">
                  {selectedIngredient.minStock} {selectedIngredient.stockUnit}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Cantidad a Ajustar ({selectedIngredient.stockUnit})
                </label>
                <input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="Ej. 1000"
                  className="w-full bg-slate-50 border border-slate-200 focus:border-purple-500 focus:bg-white rounded-lg px-3 py-2 text-sm font-mono text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Motivo del Movimiento
                </label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-purple-500 focus:bg-white rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none"
                >
                  <option value="Compra a proveedor local Oaxaca">Compra / Entrada de Proveedor</option>
                  <option value="Ajuste por conteo físico de almacén">Ajuste por Conteo Físico</option>
                  <option value="Merma por maduración o manipulación">Merma / Descarte</option>
                  <option value="Transferencia entre sucursales Zaachila-Xoxo">Transferencia entre Sucursales</option>
                </select>
              </div>
            </div>

            {/* Quick +/- Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                disabled={isAdjusting}
                onClick={() => handleApplyAdjustment(-Math.abs(Number(adjustAmount) || 0))}
                className="py-2.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
                <span>Descontar Merma (-{adjustAmount}{selectedIngredient.stockUnit})</span>
              </button>

              <button
                disabled={isAdjusting}
                onClick={() => handleApplyAdjustment(Math.abs(Number(adjustAmount) || 0))}
                className="py-2.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Sumar Entrada (+{adjustAmount}{selectedIngredient.stockUnit})</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
