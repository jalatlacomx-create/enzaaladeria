import React, { useState, useMemo } from 'react';
import { 
  X, 
  Check, 
  Plus, 
  Minus, 
  AlertTriangle, 
  Sparkles, 
  ChevronRight, 
  Info,
  Flame,
  ShieldAlert
} from 'lucide-react';
import { Ingredient, SaladSizeType, SaladSizeConfig, OrderItem, CustomSaladItem } from '../../types';
import { SALAD_SIZE_CONFIGS } from '../../data/saladConfigs';
import { COMMON_ALLERGENS } from '../../data/allergens';
import { soundManager } from '../../services/audio';

interface SaladBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredients: Ingredient[];
  onAddSaladToCart: (orderItem: OrderItem) => void;
  initialSalad?: CustomSaladItem;
}

export const SaladBuilderModal: React.FC<SaladBuilderModalProps> = ({
  isOpen,
  onClose,
  ingredients,
  onAddSaladToCart,
  initialSalad,
}) => {
  // Size selection
  const [selectedSize, setSelectedSize] = useState<SaladSizeType>(
    initialSalad?.size || 'Grande (1000ml)'
  );

  // Active step in builder: 'size' | 'bases' | 'proteins' | 'standards' | 'premiums' | 'dressings' | 'allergies'
  const [activeTab, setActiveTab] = useState<'size' | 'bases' | 'proteins' | 'standards' | 'premiums' | 'dressings' | 'allergies'>('size');

  // Selected ingredient IDs
  const [selectedBases, setSelectedBases] = useState<string[]>(initialSalad?.bases || []);
  const [selectedProteins, setSelectedProteins] = useState<string[]>(initialSalad?.proteins || []);
  const [selectedStandards, setSelectedStandards] = useState<string[]>(initialSalad?.standards || []);
  const [selectedPremiums, setSelectedPremiums] = useState<string[]>(initialSalad?.premiums || []);
  const [selectedDressings, setSelectedDressings] = useState<string[]>(initialSalad?.dressings || []);
  
  // Allergies state
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(initialSalad?.allergies || []);
  const [allergyNotes, setAllergyNotes] = useState<string>(initialSalad?.allergyNotes || '');

  const [notes, setNotes] = useState(initialSalad?.notes || '');
  const [quantity, setQuantity] = useState(1);
  const [dressingOnSide, setDressingOnSide] = useState(false);

  const currentConfig = useMemo(() => {
    return SALAD_SIZE_CONFIGS.find((c) => c.type === selectedSize) || SALAD_SIZE_CONFIGS[1];
  }, [selectedSize]);

  // Ingredients by category
  const basesList = useMemo(() => ingredients.filter((i) => i.category === 'base'), [ingredients]);
  const proteinsList = useMemo(() => ingredients.filter((i) => i.category === 'protein'), [ingredients]);
  const standardsList = useMemo(() => ingredients.filter((i) => i.category === 'standard'), [ingredients]);
  const premiumsList = useMemo(() => ingredients.filter((i) => i.category === 'premium'), [ingredients]);
  const dressingsList = useMemo(() => ingredients.filter((i) => i.category === 'dressing'), [ingredients]);

  // Toggle helpers with extra charges calculation
  const toggleItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    id: string
  ) => {
    if (list.includes(id)) {
      setList(list.filter((itemId) => itemId !== id));
    } else {
      setList([...list, id]);
    }
  };

  const toggleAllergy = (label: string) => {
    soundManager.playStatusTone();
    if (selectedAllergies.includes(label)) {
      setSelectedAllergies(selectedAllergies.filter((a) => a !== label));
    } else {
      setSelectedAllergies([...selectedAllergies, label]);
    }
  };

  // Calculate Extra Costs
  const calculation = useMemo(() => {
    let extra = 0;

    // Extra Bases
    if (selectedBases.length > currentConfig.includedBases) {
      const extraCount = selectedBases.length - currentConfig.includedBases;
      const extraItems = selectedBases.slice(currentConfig.includedBases);
      extra += extraItems.reduce((acc, id) => {
        const item = ingredients.find((i) => i.id === id);
        return acc + (item?.extraPrice || 15);
      }, 0);
    }

    // Extra Proteins
    if (selectedProteins.length > currentConfig.includedProteins) {
      const extraItems = selectedProteins.slice(currentConfig.includedProteins);
      extra += extraItems.reduce((acc, id) => {
        const item = ingredients.find((i) => i.id === id);
        return acc + (item?.extraPrice || 35);
      }, 0);
    }

    // Extra Standards
    if (selectedStandards.length > currentConfig.includedStandards) {
      const extraItems = selectedStandards.slice(currentConfig.includedStandards);
      extra += extraItems.reduce((acc, id) => {
        const item = ingredients.find((i) => i.id === id);
        return acc + (item?.extraPrice || 12);
      }, 0);
    }

    // Extra Premiums
    if (selectedPremiums.length > currentConfig.includedPremiums) {
      const extraItems = selectedPremiums.slice(currentConfig.includedPremiums);
      extra += extraItems.reduce((acc, id) => {
        const item = ingredients.find((i) => i.id === id);
        return acc + (item?.extraPrice || 25);
      }, 0);
    }

    // Extra Dressings
    if (selectedDressings.length > currentConfig.includedDressings) {
      const extraItems = selectedDressings.slice(currentConfig.includedDressings);
      extra += extraItems.reduce((acc, id) => {
        const item = ingredients.find((i) => i.id === id);
        return acc + (item?.extraPrice || 15);
      }, 0);
    }

    const unitPrice = currentConfig.basePrice + extra;
    const totalPrice = unitPrice * quantity;

    return {
      basePrice: currentConfig.basePrice,
      extraCharge: extra,
      unitPrice,
      totalPrice,
    };
  }, [
    currentConfig,
    selectedBases,
    selectedProteins,
    selectedStandards,
    selectedPremiums,
    selectedDressings,
    ingredients,
    quantity,
  ]);

  if (!isOpen) return null;

  const handleAdd = () => {
    // Generate deductions for ERP stock
    const deductions: { ingredientId: string; amount: number }[] = [];
    const allSelectedIds = [
      ...selectedBases,
      ...selectedProteins,
      ...selectedStandards,
      ...selectedPremiums,
      ...selectedDressings,
    ];

    allSelectedIds.forEach((id) => {
      const ing = ingredients.find((i) => i.id === id);
      if (ing) {
        deductions.push({
          ingredientId: id,
          amount: ing.portionSize * quantity,
        });
      }
    });

    // Build human-readable details string
    const basesNames = selectedBases.map((id) => ingredients.find((i) => i.id === id)?.name).filter(Boolean);
    const proteinsNames = selectedProteins.map((id) => ingredients.find((i) => i.id === id)?.name).filter(Boolean);
    const standardsNames = selectedStandards.map((id) => ingredients.find((i) => i.id === id)?.name).filter(Boolean);
    const premiumsNames = selectedPremiums.map((id) => ingredients.find((i) => i.id === id)?.name).filter(Boolean);
    const dressingsNames = selectedDressings.map((id) => ingredients.find((i) => i.id === id)?.name).filter(Boolean);

    const detailsParts = [
      basesNames.length ? `Base: ${basesNames.join(', ')}` : '',
      proteinsNames.length ? `Prot: ${proteinsNames.join(', ')}` : '',
      standardsNames.length ? `Top: ${standardsNames.join(', ')}` : '',
      premiumsNames.length ? `Prem: ${premiumsNames.join(', ')}` : '',
      dressingsNames.length ? `Ader: ${dressingsNames.join(', ')}${dressingOnSide ? ' (Aparte)' : ''}` : '',
      notes ? `Nota: ${notes}` : '',
    ].filter(Boolean);

    const customSalad: CustomSaladItem = {
      id: `custom-${Date.now()}`,
      name: `Ensalada Personalizada (${selectedSize})`,
      size: selectedSize,
      basePrice: calculation.basePrice,
      bases: selectedBases,
      proteins: selectedProteins,
      standards: selectedStandards,
      premiums: selectedPremiums,
      dressings: selectedDressings,
      allergies: selectedAllergies,
      allergyNotes: allergyNotes.trim(),
      notes: dressingOnSide ? `${notes} (Aderezo aparte)`.trim() : notes,
      extraCharge: calculation.extraCharge,
      finalPrice: calculation.unitPrice,
      quantity,
    };

    const orderItem: OrderItem = {
      id: `item-${Date.now()}`,
      type: 'salad',
      name: `Ensalada Personalizada ${selectedSize}`,
      details: detailsParts.join(' | '),
      price: calculation.unitPrice,
      quantity,
      allergies: selectedAllergies,
      allergyNotes: allergyNotes.trim(),
      customSalad,
      ingredientDeductions: deductions,
    };

    soundManager.playSuccessTone();
    onAddSaladToCart(orderItem);
    onClose();
  };

  const tabs = [
    { key: 'size', label: '1. Ensalada', count: 1, icon: '🥗' },
    { key: 'bases', label: '2. Base', count: selectedBases.length, max: currentConfig.includedBases, icon: '🥬' },
    { key: 'standards', label: '3. Crunch & Semillas', count: selectedStandards.length, max: currentConfig.includedStandards, icon: '🥜' },
    { key: 'dressings', label: '4. Aderezos de la Casa', count: selectedDressings.length, max: currentConfig.includedDressings, icon: '🥣' },
    { key: 'proteins', label: '5. Quesos & Extras', count: selectedProteins.length, max: currentConfig.includedProteins, icon: '🧀' },
    { key: 'allergies', label: '6. Alergias & Inocuidad', count: selectedAllergies.length, icon: '⚠️' },
  ];

  return (
    <div id="salad-builder-modal" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white border border-slate-200 w-full max-w-5xl rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Creador de Ensalada & Bowls Artesanales
              </h3>
              <p className="text-xs text-slate-500">
                Selecciona ingredientes frescos con control de extras e inventario en tiempo real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Allergies Button on Header */}
            <button
              id="header-allergies-btn"
              type="button"
              onClick={() => setActiveTab('allergies')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                selectedAllergies.length > 0
                  ? 'bg-rose-600 text-white border-rose-700 shadow-sm animate-pulse'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Alergias {selectedAllergies.length > 0 ? `(${selectedAllergies.length})` : ''}</span>
            </button>

            <button
              id="close-salad-builder-btn"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Steps Navigation Tabs */}
        <div className="bg-white border-b border-slate-200 px-4 py-2 overflow-x-auto flex items-center gap-1.5 scrollbar-none">
          {tabs.map((t) => {
            const isActive = activeTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-2 border transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
                {t.max !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                      t.count > t.max
                        ? 'bg-amber-100 text-amber-800 font-extrabold border border-amber-300'
                        : t.count === t.max
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {t.count}/{t.max}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Content: Left Step Selection + Right Live Summary */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          
          {/* Step Selector Panels */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            
            {/* STEP 1: SIZE / BOWL TYPE */}
            {activeTab === 'size' && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Paso 1: Elige el formato y tamaño
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SALAD_SIZE_CONFIGS.map((cfg) => {
                    const isSelected = selectedSize === cfg.type;
                    return (
                      <div
                        key={cfg.type}
                        onClick={() => setSelectedSize(cfg.type)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 shadow-sm'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl">{cfg.icon}</span>
                            <div>
                              <h5 className="text-sm font-bold text-slate-800">{cfg.type}</h5>
                              <p className="text-xs text-slate-500 mt-0.5">{cfg.description}</p>
                            </div>
                          </div>
                          <span className="text-sm font-extrabold text-emerald-700 font-mono">
                            ${cfg.basePrice}
                          </span>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {cfg.includedBases} {cfg.includedBases === 1 ? 'Base' : 'Bases'}
                          </span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {cfg.includedProteins} {cfg.includedProteins === 1 ? 'Proteína' : 'Proteínas'}
                          </span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {cfg.includedStandards} Toppings
                          </span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {cfg.includedPremiums} Premium
                          </span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {cfg.includedDressings} Aderezo
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: BASES */}
            {activeTab === 'bases' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Paso 2: Selecciona Bases ({selectedBases.length}/{currentConfig.includedBases} incluidas)
                  </h4>
                  {selectedBases.length > currentConfig.includedBases && (
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                      +{selectedBases.length - currentConfig.includedBases} extra(s)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {basesList.map((ing) => {
                    const isSelected = selectedBases.includes(ing.id);
                    const isOutOfStock = !ing.isAvailable || ing.stock <= 0;

                    return (
                      <div
                        key={ing.id}
                        onClick={() => !isOutOfStock && toggleItem(selectedBases, setSelectedBases, ing.id)}
                        className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                          isOutOfStock
                            ? 'opacity-40 bg-slate-100 border-slate-200 cursor-not-allowed'
                            : isSelected
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 cursor-pointer'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{ing.emoji || '🥬'}</span>
                          <div>
                            <div className="text-xs font-bold text-slate-800">{ing.name}</div>
                            <div className="text-[10px] text-slate-500">Porción: {ing.portionSize}{ing.stockUnit}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isOutOfStock ? (
                            <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                              Agotado
                            </span>
                          ) : isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-500">
                              +${ing.extraPrice} ext
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 3: PROTEINS */}
            {activeTab === 'proteins' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Paso 3: Selecciona Proteínas ({selectedProteins.length}/{currentConfig.includedProteins} incluidas)
                  </h4>
                  {selectedProteins.length > currentConfig.includedProteins && (
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                      +{selectedProteins.length - currentConfig.includedProteins} extra(s)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {proteinsList.map((ing) => {
                    const isSelected = selectedProteins.includes(ing.id);
                    const isOutOfStock = !ing.isAvailable || ing.stock <= 0;

                    return (
                      <div
                        key={ing.id}
                        onClick={() => !isOutOfStock && toggleItem(selectedProteins, setSelectedProteins, ing.id)}
                        className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                          isOutOfStock
                            ? 'opacity-40 bg-slate-100 border-slate-200 cursor-not-allowed'
                            : isSelected
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 cursor-pointer'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{ing.emoji || '🍗'}</span>
                          <div>
                            <div className="text-xs font-bold text-slate-800">{ing.name}</div>
                            <div className="text-[10px] text-slate-500">Porción: {ing.portionSize}{ing.stockUnit}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isOutOfStock ? (
                            <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                              Agotado
                            </span>
                          ) : isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-500">
                              +${ing.extraPrice} ext
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: STANDARD TOPPINGS */}
            {activeTab === 'standards' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Paso 4: Toppings Estándar ({selectedStandards.length}/{currentConfig.includedStandards} incluidos)
                  </h4>
                  {selectedStandards.length > currentConfig.includedStandards && (
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                      +{selectedStandards.length - currentConfig.includedStandards} extra(s)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {standardsList.map((ing) => {
                    const isSelected = selectedStandards.includes(ing.id);
                    const isOutOfStock = !ing.isAvailable || ing.stock <= 0;

                    return (
                      <div
                        key={ing.id}
                        onClick={() => !isOutOfStock && toggleItem(selectedStandards, setSelectedStandards, ing.id)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                          isOutOfStock
                            ? 'opacity-40 bg-slate-100 border-slate-200 cursor-not-allowed'
                            : isSelected
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 cursor-pointer'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{ing.emoji || '🍅'}</span>
                          <span className="text-xs font-medium text-slate-800 line-clamp-1">{ing.name}</span>
                        </div>

                        {isSelected && (
                          <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 5: PREMIUM TOPPINGS */}
            {activeTab === 'premiums' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Paso 5: Toppings Premium ({selectedPremiums.length}/{currentConfig.includedPremiums} incluidos)
                  </h4>
                  {selectedPremiums.length > currentConfig.includedPremiums && (
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                      +{selectedPremiums.length - currentConfig.includedPremiums} extra(s)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {premiumsList.map((ing) => {
                    const isSelected = selectedPremiums.includes(ing.id);
                    const isOutOfStock = !ing.isAvailable || ing.stock <= 0;

                    return (
                      <div
                        key={ing.id}
                        onClick={() => !isOutOfStock && toggleItem(selectedPremiums, setSelectedPremiums, ing.id)}
                        className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                          isOutOfStock
                            ? 'opacity-40 bg-slate-100 border-slate-200 cursor-not-allowed'
                            : isSelected
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 cursor-pointer'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{ing.emoji || '🥑'}</span>
                          <div>
                            <div className="text-xs font-bold text-slate-800">{ing.name}</div>
                            <div className="text-[10px] text-amber-700 font-medium">Topping Gourmet</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-500">
                              +${ing.extraPrice} ext
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 6: DRESSINGS & NOTES */}
            {activeTab === 'dressings' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Paso 6: Aderezos Artesanales de la Casa ({selectedDressings.length}/{currentConfig.includedDressings} incluidos)
                  </h4>
                  <label className="flex items-center gap-2 text-xs text-amber-800 cursor-pointer bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    <input
                      type="checkbox"
                      checked={dressingOnSide}
                      onChange={(e) => setDressingOnSide(e.target.checked)}
                      className="rounded accent-amber-600 cursor-pointer"
                    />
                    <span>Servir aderezo aparte (en vasito)</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dressingsList.map((ing) => {
                    const isSelected = selectedDressings.includes(ing.id);
                    const isOutOfStock = !ing.isAvailable || ing.stock <= 0;

                    return (
                      <div
                        key={ing.id}
                        onClick={() => !isOutOfStock && toggleItem(selectedDressings, setSelectedDressings, ing.id)}
                        className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                          isOutOfStock
                            ? 'opacity-40 bg-slate-100 border-slate-200 cursor-not-allowed'
                            : isSelected
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 cursor-pointer'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{ing.emoji || '🌿'}</span>
                          <div>
                            <div className="text-xs font-bold text-slate-800">{ing.name}</div>
                            <div className="text-[10px] text-slate-500">Porción: 45ml artesanal</div>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Kitchen Special Notes */}
                <div className="pt-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Instrucciones Especiales para Cocina / KDS
                  </label>
                  <textarea
                    id="salad-kitchen-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Pollo muy bien dorado, sin cebolla, extra crujientes los garbanzos..."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-lg px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none resize-none"
                  />
                </div>
              </div>
            )}

            {/* STEP 6: ALLERGIES & RESTRICTIONS */}
            {activeTab === 'allergies' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    <span>Paso 6: Alergias & Inocuidad Alimentaria ({selectedAllergies.length} seleccionadas)</span>
                  </h4>
                  {selectedAllergies.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedAllergies([])}
                      className="text-xs text-rose-600 hover:text-rose-800 font-semibold"
                    >
                      Limpiar
                    </button>
                  )}
                </div>

                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-rose-900">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p>
                    Los alérgenos seleccionados se imprimirán en <strong>rojo/destacado en el ticket</strong> y alertarán al KDS para usar pinzas y tablas limpias.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {COMMON_ALLERGENS.map((alg) => {
                    const isSelected = selectedAllergies.includes(alg.label);
                    return (
                      <button
                        key={alg.id}
                        type="button"
                        onClick={() => toggleAllergy(alg.label)}
                        className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-rose-100 border-rose-500 ring-2 ring-rose-500 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{alg.icon}</span>
                          <span className={`text-xs font-bold ${isSelected ? 'text-rose-950' : 'text-slate-800'}`}>
                            {alg.label}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Detalle de Alergia o Intolerancia Específica
                  </label>
                  <input
                    type="text"
                    value={allergyNotes}
                    onChange={(e) => setAllergyNotes(e.target.value)}
                    placeholder="Ej. Alergia severa a nuez de castilla, celiaquía estricta..."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-rose-500 focus:bg-white rounded-lg px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

          </div>

          {/* Right Summary & Price Breakdown Sidebar */}
          <div className="w-full lg:w-80 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 p-4 flex flex-col justify-between overflow-y-auto">
            
            <div className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{selectedSize}</h4>
                  <span className="text-[11px] text-slate-500">Resumen en Vivo</span>
                </div>
                <span className="text-lg font-black text-emerald-700 font-mono">
                  ${calculation.unitPrice} MXN
                </span>
              </div>

              {/* Selected Allergies Warning Pill in Summary */}
              {selectedAllergies.length > 0 && (
                <div className="bg-rose-50 border border-rose-300 rounded-lg p-2.5 text-xs text-rose-900">
                  <div className="font-bold flex items-center gap-1 text-[11px] text-rose-700 mb-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>ALERGIAS DECLARADAS:</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedAllergies.map((a) => (
                      <span key={a} className="bg-rose-200/80 px-1.5 py-0.5 rounded text-[10px] font-bold">
                        ⚠️ {a}
                      </span>
                    ))}
                  </div>
                  {allergyNotes && (
                    <div className="text-[10px] text-rose-800 italic mt-1 font-semibold">
                      Nota: {allergyNotes}
                    </div>
                  )}
                </div>
              )}

              {/* Selected Ingredients Badges */}
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Bases ({selectedBases.length}):</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedBases.map((id) => (
                      <span key={id} className="bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px] text-slate-700">
                        {ingredients.find((i) => i.id === id)?.name.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Proteínas ({selectedProteins.length}):</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedProteins.map((id) => (
                      <span key={id} className="bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px] text-slate-700">
                        {ingredients.find((i) => i.id === id)?.name.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Toppings ({selectedStandards.length + selectedPremiums.length}):</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {[...selectedStandards, ...selectedPremiums].map((id) => (
                      <span key={id} className="bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px] text-slate-700">
                        {ingredients.find((i) => i.id === id)?.name.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Aderezos ({selectedDressings.length}):</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedDressings.map((id) => (
                      <span key={id} className="bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px] text-slate-700">
                        {ingredients.find((i) => i.id === id)?.name.split(' ')[0]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Price Details */}
              <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs shadow-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Precio Base:</span>
                  <span>${calculation.basePrice}</span>
                </div>
                {calculation.extraCharge > 0 && (
                  <div className="flex justify-between text-amber-700 font-semibold">
                    <span>Cargos Extras:</span>
                    <span>+${calculation.extraCharge}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-slate-800">
                  <span>Total Unitario:</span>
                  <span className="text-emerald-700 font-mono">${calculation.unitPrice}</span>
                </div>
              </div>

              {/* Quantity Counter */}
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2">
                <span className="text-xs font-semibold text-slate-700 ml-2">Cantidad:</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-sm font-bold text-slate-800 font-mono w-6 text-center">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <button
                id="add-salad-to-order-btn"
                onClick={handleAdd}
                className="w-full py-3 rounded-lg text-xs font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Agregar a la Orden (${calculation.totalPrice} MXN)</span>
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
