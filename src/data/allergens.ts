export interface AllergenOption {
  id: string;
  label: string;
  category: 'severe' | 'dietary' | 'preference';
  icon: string;
  color: string;
}

export const COMMON_ALLERGENS: AllergenOption[] = [
  { id: 'nueces', label: 'Nueces / Frutos Secos', category: 'severe', icon: '🌰', color: 'bg-rose-50 border-rose-300 text-rose-800' },
  { id: 'lacteos', label: 'Lácteos / Quesos', category: 'severe', icon: '🧀', color: 'bg-amber-50 border-amber-300 text-amber-800' },
  { id: 'gluten', label: 'Gluten / Trigo', category: 'severe', icon: '🌾', color: 'bg-amber-50 border-amber-300 text-amber-800' },
  { id: 'cacahuate', label: 'Cacahuate / Maní', category: 'severe', icon: '🥜', color: 'bg-rose-50 border-rose-300 text-rose-800' },
  { id: 'mariscos', label: 'Mariscos / Pescado', category: 'severe', icon: '🐟', color: 'bg-rose-50 border-rose-300 text-rose-800' },
  { id: 'sesamo', label: 'Sésamo / Ajonjolí', category: 'severe', icon: '🌱', color: 'bg-amber-50 border-amber-300 text-amber-800' },
  { id: 'huevo', label: 'Huevo / Mayonesa', category: 'severe', icon: '🥚', color: 'bg-amber-50 border-amber-300 text-amber-800' },
  { id: 'soja', label: 'Soya / Edamames', category: 'severe', icon: '🫘', color: 'bg-amber-50 border-amber-300 text-amber-800' },
  { id: 'sin_cebolla', label: 'Sin Cebolla', category: 'preference', icon: '🧅', color: 'bg-purple-50 border-purple-300 text-purple-800' },
  { id: 'sin_ajo', label: 'Sin Ajo', category: 'preference', icon: '🧄', color: 'bg-purple-50 border-purple-300 text-purple-800' },
  { id: 'sin_picante', label: 'Sin Picante / Sin Chile', category: 'preference', icon: '🌶️', color: 'bg-red-50 border-red-300 text-red-800' },
  { id: 'vegano', label: 'Vegano Estricto', category: 'dietary', icon: '🥗', color: 'bg-emerald-50 border-emerald-300 text-emerald-800' },
];
