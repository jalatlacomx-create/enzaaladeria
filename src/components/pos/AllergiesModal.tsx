import React, { useState } from 'react';
import { 
  X, 
  Check, 
  ShieldAlert, 
  AlertTriangle, 
  Info,
  Sparkles,
  Heart
} from 'lucide-react';
import { COMMON_ALLERGENS, AllergenOption } from '../../data/allergens';
import { soundManager } from '../../services/audio';

interface AllergiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAllergies: string[];
  allergyNotes: string;
  onSave: (allergies: string[], notes: string) => void;
  title?: string;
  subtitle?: string;
}

export const AllergiesModal: React.FC<AllergiesModalProps> = ({
  isOpen,
  onClose,
  selectedAllergies: initialSelected,
  allergyNotes: initialNotes,
  onSave,
  title = 'Alergias y Restricciones Alimentarias',
  subtitle = 'Selecciona alérgenos para activar protocolos de inocuidad en cocina y KDS',
}) => {
  const [selected, setSelected] = useState<string[]>(initialSelected || []);
  const [notes, setNotes] = useState<string>(initialNotes || '');

  if (!isOpen) return null;

  const toggleAllergen = (label: string) => {
    soundManager.playStatusTone();
    if (selected.includes(label)) {
      setSelected(selected.filter((item) => item !== label));
    } else {
      setSelected([...selected, label]);
    }
  };

  const handleSave = () => {
    soundManager.playSuccessTone();
    onSave(selected, notes.trim());
    onClose();
  };

  const handleClear = () => {
    setSelected([]);
    setNotes('');
  };

  const severeAllergens = COMMON_ALLERGENS.filter((a) => a.category === 'severe');
  const dietaryAllergens = COMMON_ALLERGENS.filter((a) => a.category === 'dietary');
  const preferenceAllergens = COMMON_ALLERGENS.filter((a) => a.category === 'preference');

  return (
    <div id="allergies-modal" className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white border border-slate-200 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-5 py-4 bg-rose-50/70 border-b border-rose-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-700">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-rose-950 flex items-center gap-2">
                {title}
                {selected.length > 0 && (
                  <span className="text-xs bg-rose-600 text-white px-2 py-0.5 rounded-full font-bold">
                    {selected.length} activas
                  </span>
                )}
              </h3>
              <p className="text-xs text-rose-700">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          
          {/* Important banner */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Las alertas de alergia se imprimirán en <strong>rojo/destacado en el ticket de papel</strong> y parpadearán en la <strong>pantalla de cocina (KDS)</strong> para desinfectar pinzas y tablas de corte.
            </p>
          </div>

          {/* 1. Severe Allergens */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
              <span>🚨 Alérgenos Comunes Severos</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {severeAllergens.map((alg) => {
                const isSelected = selected.includes(alg.label);
                return (
                  <button
                    key={alg.id}
                    type="button"
                    onClick={() => toggleAllergen(alg.label)}
                    className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-rose-100 border-rose-500 ring-2 ring-rose-500 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{alg.icon}</span>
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
          </div>

          {/* 2. Dietary Preferences / Exclusions */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <span>🥗 Exclusiones & Preferencias Dietéticas</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[...dietaryAllergens, ...preferenceAllergens].map((alg) => {
                const isSelected = selected.includes(alg.label);
                return (
                  <button
                    key={alg.id}
                    type="button"
                    onClick={() => toggleAllergen(alg.label)}
                    className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-100 border-purple-500 ring-2 ring-purple-500 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{alg.icon}</span>
                      <span className={`text-xs font-bold ${isSelected ? 'text-purple-950' : 'text-slate-800'}`}>
                        {alg.label}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Custom Allergy Instructions */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-700 block">
              Especificaciones o Alergias no listadas (Texto libre para Cocina)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Alergia severa a nuez de la india, intolerante estricto a lactosa, sin aderezo cremoso..."
              className="w-full bg-slate-50 border border-slate-200 focus:border-rose-500 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Active summary pill tags */}
          {selected.length > 0 && (
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Alérgenos que se enviarán a cocina y ticket:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selected.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 text-[11px] font-bold bg-rose-100 text-rose-900 border border-rose-300 px-2.5 py-1 rounded-lg"
                  >
                    <span>⚠️ {item}</span>
                    <button
                      type="button"
                      onClick={() => toggleAllergen(item)}
                      className="hover:text-rose-950 ml-1 text-rose-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            Limpiar Alergias
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Guardar Alergias ({selected.length})</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
