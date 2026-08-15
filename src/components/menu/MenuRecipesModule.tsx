import React, { useState, useMemo } from 'react';
import { 
  UtensilsCrossed, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  DollarSign, 
  Percent, 
  Layers, 
  Sparkles, 
  Check, 
  Search, 
  Scale, 
  ArrowRight,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Branch, DishRecipe, Ingredient, RecipePortion } from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';

interface MenuRecipesModuleProps {
  branch: Branch;
  ingredients: Ingredient[];
  setIngredients: React.Dispatch<React.SetStateAction<Ingredient[]>>;
  recipes: DishRecipe[];
  setRecipes: React.Dispatch<React.SetStateAction<DishRecipe[]>>;
}

export const MenuRecipesModule: React.FC<MenuRecipesModuleProps> = ({
  branch,
  ingredients,
  setIngredients,
  recipes,
  setRecipes,
}) => {
  const [activeTab, setActiveTab] = useState<'recipes' | 'ingredients_pricing'>('recipes');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Recipe Modal for Create / Edit
  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<DishRecipe | null>(null);
  
  // New/Edit Recipe Form State
  const [recipeName, setRecipeName] = useState('');
  const [recipeCategory, setRecipeCategory] = useState<'Ensaladas' | 'Bowls' | 'Combos' | 'Bebidas' | 'Snacks'>('Ensaladas');
  const [recipeDescription, setRecipeDescription] = useState('');
  const [recipeBasePrice, setRecipeBasePrice] = useState<number>(145);
  const [recipeSize, setRecipeSize] = useState('Grande (1000ml)');
  const [recipeTag, setRecipeTag] = useState('Especialidad');
  const [recipeEmoji, setRecipeEmoji] = useState('🥗');
  const [recipePortions, setRecipePortions] = useState<RecipePortion[]>([]);

  // Selected ingredient to add to recipe
  const [selectedIngToAdd, setSelectedIngToAdd] = useState<string>('');
  const [portionAmountToAdd, setPortionAmountToAdd] = useState<number>(50);

  // In-table quick price edit for ingredients
  const [editingIngPriceId, setEditingIngPriceId] = useState<string | null>(null);
  const [tempCostPrice, setTempCostPrice] = useState<number>(0);
  const [tempExtraPrice, setTempExtraPrice] = useState<number>(0);

  // Filtered recipes
  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      if (selectedCategory !== 'all' && r.category !== selectedCategory) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [recipes, selectedCategory, searchTerm]);

  // Open Create Recipe Modal
  const handleOpenCreateRecipe = () => {
    setEditingRecipe(null);
    setRecipeName('');
    setRecipeCategory('Ensaladas');
    setRecipeDescription('');
    setRecipeBasePrice(145);
    setRecipeSize('Grande (1000ml)');
    setRecipeTag('Nueva Receta');
    setRecipeEmoji('🥗');
    // Default starting portion (e.g. Roman Lettuce 80g)
    const defIng = ingredients.find((i) => i.category === 'base') || ingredients[0];
    setRecipePortions(
      defIng
        ? [
            {
              ingredientId: defIng.id,
              ingredientName: defIng.name,
              amount: defIng.portionSize || 80,
              unit: defIng.stockUnit,
              category: defIng.category,
            },
          ]
        : []
    );
    setIsRecipeModalOpen(true);
  };

  // Open Edit Recipe Modal
  const handleOpenEditRecipe = (r: DishRecipe) => {
    setEditingRecipe(r);
    setRecipeName(r.name);
    setRecipeCategory(r.category);
    setRecipeDescription(r.description);
    setRecipeBasePrice(r.basePrice);
    setRecipeSize(r.size || 'Grande (1000ml)');
    setRecipeTag(r.tag || '');
    setRecipeEmoji(r.emoji || '🥗');
    setRecipePortions(r.portions || []);
    setIsRecipeModalOpen(true);
  };

  // Add portion to recipe
  const handleAddPortionToRecipe = () => {
    if (!selectedIngToAdd) return;
    const ing = ingredients.find((i) => i.id === selectedIngToAdd);
    if (!ing) return;

    // Check if already in recipe
    const existingIdx = recipePortions.findIndex((p) => p.ingredientId === ing.id);
    if (existingIdx !== -1) {
      const updated = [...recipePortions];
      updated[existingIdx].amount += portionAmountToAdd;
      setRecipePortions(updated);
    } else {
      setRecipePortions([
        ...recipePortions,
        {
          ingredientId: ing.id,
          ingredientName: ing.name,
          amount: portionAmountToAdd,
          unit: ing.stockUnit,
          category: ing.category,
        },
      ]);
    }
    soundManager.playStatusTone();
  };

  const handleRemovePortion = (ingId: string) => {
    setRecipePortions(recipePortions.filter((p) => p.ingredientId !== ingId));
  };

  const handleUpdatePortionAmount = (ingId: string, amount: number) => {
    setRecipePortions(
      recipePortions.map((p) => (p.ingredientId === ingId ? { ...p, amount: Math.max(1, amount) } : p))
    );
  };

  // Calculate production cost for active recipe modal
  const calculatedModalCost = useMemo(() => {
    return recipePortions.reduce((acc, p) => {
      const ing = ingredients.find((i) => i.id === p.ingredientId);
      const unitCost = ing?.costPerUnit || 0.1;
      return acc + unitCost * p.amount;
    }, 0);
  }, [recipePortions, ingredients]);

  const calculatedModalMargin = useMemo(() => {
    const profit = recipeBasePrice - calculatedModalCost;
    const marginPct = recipeBasePrice > 0 ? Math.round((profit / recipeBasePrice) * 100) : 0;
    return { profit, marginPct };
  }, [recipeBasePrice, calculatedModalCost]);

  // Save recipe
  const handleSaveRecipe = async () => {
    if (!recipeName.trim()) {
      alert('Por favor ingrese el nombre de la receta');
      return;
    }
    if (recipePortions.length === 0) {
      alert('Por favor agregue al menos un insumo con su gramaje a la receta');
      return;
    }

    try {
      const recipeData: Partial<DishRecipe> = {
        name: recipeName.trim(),
        category: recipeCategory,
        description: recipeDescription.trim(),
        basePrice: Number(recipeBasePrice),
        costPrice: Number(calculatedModalCost.toFixed(2)),
        isAvailable: true,
        emoji: recipeEmoji,
        tag: recipeTag,
        size: recipeSize,
        portions: recipePortions,
      };

      if (editingRecipe) {
        const updated = await api.updateRecipe(editingRecipe.id, recipeData);
        setRecipes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      } else {
        const created = await api.createRecipe(recipeData);
        setRecipes((prev) => [created, ...prev]);
      }

      setIsRecipeModalOpen(false);
      soundManager.playSuccessTone();
    } catch (err) {
      console.error('Error saving recipe:', err);
      alert('Hubo un error al guardar la receta.');
    }
  };

  // Delete recipe
  const handleDeleteRecipe = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta receta del menú?')) return;
    try {
      await api.deleteRecipe(id);
      setRecipes((prev) => prev.filter((r) => r.id !== id));
      soundManager.playStatusTone();
    } catch (err) {
      console.error('Error deleting recipe:', err);
    }
  };

  // Save ingredient price edit
  const handleSaveIngPrice = async (ing: Ingredient) => {
    try {
      const updated = await api.updateIngredient(ing.id, {
        costPerUnit: tempCostPrice,
        extraPrice: tempExtraPrice,
      });
      setIngredients((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setEditingIngPriceId(null);
      soundManager.playSuccessTone();
    } catch (err) {
      console.error('Error updating ingredient pricing:', err);
    }
  };

  return (
    <div id="menu-recetas-module" className="flex flex-col h-full space-y-3 overflow-y-auto">
      
      {/* Header Bar */}
      <div className="bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-base">
            5
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-tight">
              Pág 5: Menú, Toppings & Gramajes de Recetas
            </h2>
            <p className="text-xs text-slate-500">
              Configuración de escandallos, porciones exactas en gramos y control de precios de venta
            </p>
          </div>
        </div>

        {/* Tab switcher + Create Button */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold border border-slate-200">
            <button
              onClick={() => setActiveTab('recipes')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'recipes' ? 'bg-white shadow text-emerald-800 font-bold' : 'text-slate-600'
              }`}
            >
              🥗 Recetas del Menú ({recipes.length})
            </button>
            <button
              onClick={() => setActiveTab('ingredients_pricing')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'ingredients_pricing' ? 'bg-white shadow text-emerald-800 font-bold' : 'text-slate-600'
              }`}
            >
              🥑 Precios & Toppings ({ingredients.length})
            </button>
          </div>

          <button
            id="create-new-recipe-btn"
            onClick={handleOpenCreateRecipe}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nueva Receta</span>
          </button>
        </div>
      </div>

      {/* Main View Body */}
      {activeTab === 'recipes' ? (
        <div className="space-y-3 flex-1 flex flex-col min-h-0">
          
          {/* Search and Category Filter */}
          <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar receta (ej. César Suprema, Tuxtepecana, Mediterránea)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto text-xs">
              {['all', 'Ensaladas', 'Bowls', 'Combos', 'Bebidas'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] whitespace-nowrap transition-all ${
                    selectedCategory === cat ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'Todas' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Recipes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto flex-1 max-h-[calc(100vh-250px)]">
            {filteredRecipes.map((recipe) => {
              // Calculate live production cost from ingredients
              const liveCost = recipe.portions.reduce((acc, p) => {
                const ing = ingredients.find((i) => i.id === p.ingredientId);
                return acc + (ing?.costPerUnit || 0.1) * p.amount;
              }, 0);
              const marginPct = recipe.basePrice > 0 ? Math.round(((recipe.basePrice - liveCost) / recipe.basePrice) * 100) : 0;

              return (
                <div
                  key={recipe.id}
                  className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm hover:border-emerald-300 transition-all flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl p-2 bg-emerald-50 rounded-xl">{recipe.emoji || '🥗'}</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-slate-900 text-sm">{recipe.name}</h3>
                            {recipe.tag && (
                              <span className="bg-amber-100 text-amber-900 text-[10px] px-1.5 py-0.5 rounded font-bold">
                                {recipe.tag}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">{recipe.size || 'Porción Estándar'}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditRecipe(recipe)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="Modificar receta y gramajes"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteRecipe(recipe.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Eliminar receta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{recipe.description}</p>

                    {/* Portions & Grammage Breakdown */}
                    <div className="mt-3 bg-slate-50 rounded-lg p-2.5 border border-slate-100 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                        <span>Gramajes de Receta:</span>
                        <span>{recipe.portions.length} ingredientes</span>
                      </p>
                      <div className="space-y-1 max-h-24 overflow-y-auto text-[11px]">
                        {recipe.portions.map((portion, idx) => (
                          <div key={idx} className="flex items-center justify-between text-slate-700">
                            <span className="truncate max-w-[160px]">• {portion.ingredientName}</span>
                            <span className="font-mono font-bold text-emerald-800">
                              {portion.amount} {portion.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Financial Metrics */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Costo Insumos:</span>
                      <span className="font-bold text-slate-700 font-mono">${liveCost.toFixed(2)}</span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block">Margen Bruto:</span>
                      <span className="font-bold text-emerald-700 font-mono">{marginPct}%</span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Precio Carta:</span>
                      <span className="text-base font-black text-emerald-800 font-mono">${recipe.basePrice}</span>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>

        </div>
      ) : (
        /* Ingredients & Toppings Pricing Table */
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex-1 flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
              Catálogo de Insumos: Costo Unitario & Precio de Extra al Cliente
            </h3>
            <span className="text-xs text-slate-500">
              Modifica costos para que el escandallo se recalcule en automático
            </span>
          </div>

          <div className="overflow-x-auto overflow-y-auto flex-1 max-h-[calc(100vh-260px)]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 sticky top-0 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Insumo</th>
                  <th className="py-2.5 px-3">Categoría</th>
                  <th className="py-2.5 px-3">Unidad</th>
                  <th className="py-2.5 px-3 text-right">Costo x Unidad ($)</th>
                  <th className="py-2.5 px-3 text-right">Porción Estándar</th>
                  <th className="py-2.5 px-3 text-right">Costo x Porción</th>
                  <th className="py-2.5 px-3 text-right">Precio Extra Cliente ($)</th>
                  <th className="py-2.5 px-3 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {ingredients.map((ing) => {
                  const isEditing = editingIngPriceId === ing.id;

                  return (
                    <tr key={ing.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{ing.emoji || '🥗'}</span>
                          <span className="font-bold text-slate-900">{ing.name}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-semibold capitalize">
                          {ing.category}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 font-mono text-slate-600">{ing.stockUnit}</td>

                      {/* Cost per unit */}
                      <td className="py-2.5 px-3 text-right font-mono">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.01"
                            value={tempCostPrice}
                            onChange={(e) => setTempCostPrice(Number(e.target.value))}
                            className="w-20 bg-white border border-emerald-500 rounded px-1.5 py-0.5 text-right font-mono text-xs"
                          />
                        ) : (
                          <span>${ing.costPerUnit.toFixed(2)} /{ing.stockUnit}</span>
                        )}
                      </td>

                      {/* Portion Size */}
                      <td className="py-2.5 px-3 text-right font-mono">
                        {ing.portionSize} {ing.stockUnit}
                      </td>

                      {/* Cost per portion */}
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-700">
                        ${(ing.costPerUnit * ing.portionSize).toFixed(2)}
                      </td>

                      {/* Extra Price for Customer */}
                      <td className="py-2.5 px-3 text-right font-mono">
                        {isEditing ? (
                          <input
                            type="number"
                            value={tempExtraPrice}
                            onChange={(e) => setTempExtraPrice(Number(e.target.value))}
                            className="w-16 bg-white border border-emerald-500 rounded px-1.5 py-0.5 text-right font-mono text-xs"
                          />
                        ) : (
                          <span className="font-bold text-emerald-800">+${ing.extraPrice}</span>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td className="py-2.5 px-3 text-center">
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleSaveIngPrice(ing)}
                              className="p-1 bg-emerald-700 text-white rounded hover:bg-emerald-800 transition-colors"
                              title="Guardar precio"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingIngPriceId(null)}
                              className="p-1 bg-slate-200 text-slate-700 rounded hover:bg-slate-300 transition-colors"
                              title="Cancelar"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingIngPriceId(ing.id);
                              setTempCostPrice(ing.costPerUnit);
                              setTempExtraPrice(ing.extraPrice);
                            }}
                            className="px-2 py-1 bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 rounded font-semibold text-[10px] transition-colors"
                          >
                            Modificar
                          </button>
                        )}
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Recipe & Grammages */}
      {isRecipeModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-base">
                  {recipeEmoji}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {editingRecipe ? 'Modificar Receta y Gramajes' : 'Nueva Receta de Menú & Escandallo'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Define las porciones en gramos para el descuento automático de stock
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsRecipeModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-base"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
              
              {/* Row 1: Name, Category, Emoji */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Emoji</label>
                  <input
                    type="text"
                    value={recipeEmoji}
                    onChange={(e) => setRecipeEmoji(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-center text-lg focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nombre del Platillo <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Bowl Zaachila Proteico"
                    value={recipeName}
                    onChange={(e) => setRecipeName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Categoría</label>
                  <select
                    value={recipeCategory}
                    onChange={(e) => setRecipeCategory(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-semibold text-slate-800 focus:bg-white"
                  >
                    <option value="Ensaladas">Ensaladas</option>
                    <option value="Bowls">Bowls</option>
                    <option value="Combos">Combos</option>
                    <option value="Bebidas">Bebidas</option>
                    <option value="Snacks">Snacks</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Size, Tag, Base Price */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tamaño / Formato</label>
                  <input
                    type="text"
                    placeholder="Grande (1000ml), Mediana..."
                    value={recipeSize}
                    onChange={(e) => setRecipeSize(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Etiqueta</label>
                  <input
                    type="text"
                    placeholder="Más Vendida, Especialidad..."
                    value={recipeTag}
                    onChange={(e) => setRecipeTag(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Precio Venta al Público ($ MXN)
                  </label>
                  <input
                    type="number"
                    value={recipeBasePrice}
                    onChange={(e) => setRecipeBasePrice(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 font-mono font-bold text-emerald-800 text-sm focus:bg-white"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción en Menú</label>
                <textarea
                  rows={2}
                  placeholder="Ingredientes detallados para la comanda..."
                  value={recipeDescription}
                  onChange={(e) => setRecipeDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:bg-white resize-none"
                />
              </div>

              <hr className="border-slate-100" />

              {/* Grammage & Recipe Portions Builder */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-xs text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5" />
                    Ingredientes & Gramajes Específicos
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    {recipePortions.length} insumos en esta receta
                  </span>
                </div>

                {/* Add Portion Row */}
                <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-2.5 flex flex-col sm:flex-row items-center gap-2 mb-3">
                  <div className="flex-1 w-full">
                    <select
                      value={selectedIngToAdd}
                      onChange={(e) => setSelectedIngToAdd(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs font-semibold"
                    >
                      <option value="">-- Seleccionar Insumo del Catálogo --</option>
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.emoji} {ing.name} ({ing.category}) - ${ing.costPerUnit}/{ing.stockUnit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        placeholder="Cantidad"
                        value={portionAmountToAdd}
                        onChange={(e) => setPortionAmountToAdd(Number(e.target.value))}
                        className="w-20 bg-white border border-slate-300 rounded-lg p-1.5 text-xs font-mono font-bold text-center"
                      />
                      <span className="text-[11px] font-mono text-slate-500">
                        {ingredients.find((i) => i.id === selectedIngToAdd)?.stockUnit || 'g'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddPortionToRecipe}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs whitespace-nowrap shadow"
                    >
                      + Añadir a Receta
                    </button>
                  </div>
                </div>

                {/* Portions Table */}
                {recipePortions.length === 0 ? (
                  <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-slate-400 text-xs">
                    No has añadido ingredientes. Selecciona un insumo arriba y su gramaje.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
                    {recipePortions.map((p) => {
                      const ing = ingredients.find((i) => i.id === p.ingredientId);
                      const portionCost = (ing?.costPerUnit || 0.1) * p.amount;

                      return (
                        <div key={p.ingredientId} className="p-2.5 bg-white flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span>{ing?.emoji || '🥗'}</span>
                            <div className="truncate">
                              <p className="font-bold text-slate-800 truncate">{p.ingredientName}</p>
                              <p className="text-[10px] text-slate-400">
                                Costo unitario: ${ing?.costPerUnit || 0.1}/{p.unit}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={p.amount}
                                onChange={(e) => handleUpdatePortionAmount(p.ingredientId, Number(e.target.value))}
                                className="w-16 bg-slate-50 border border-slate-200 rounded p-1 text-center font-mono font-bold text-xs"
                              />
                              <span className="font-mono text-slate-500 text-[11px]">{p.unit}</span>
                            </div>

                            <span className="font-mono font-bold text-slate-700 w-16 text-right">
                              ${portionCost.toFixed(2)}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleRemovePortion(p.ingredientId)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                              title="Quitar de receta"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Financial Calculation Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">Costo de Insumos:</span>
                  <span className="font-mono font-bold text-slate-800 text-sm">
                    ${calculatedModalCost.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Ganancia Bruta:</span>
                  <span className="font-mono font-bold text-emerald-700 text-sm">
                    ${calculatedModalMargin.profit.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Margen Porcentual:</span>
                  <span className="font-mono font-bold text-emerald-800 text-sm">
                    {calculatedModalMargin.marginPct}%
                  </span>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsRecipeModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveRecipe}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow transition-all flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar Receta & Gramajes</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
