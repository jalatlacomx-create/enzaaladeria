import React from 'react';
import { 
  UserPlus,
  ShoppingBag, 
  UtensilsCrossed, 
  ShieldAlert, 
  BookOpen,
  BarChart3, 
  Bike, 
  Users,
  HelpCircle
} from 'lucide-react';
import { ActiveModule } from '../types';

interface SidebarProps {
  activeModule: ActiveModule;
  onSelectModule: (module: ActiveModule) => void;
  kdsCount?: number;
  deliveryCount?: number;
  lowStockCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  kdsCount = 0,
  deliveryCount = 0,
  lowStockCount = 0,
}) => {
  const isModuleActive = (target: ActiveModule, aliases: ActiveModule[] = []) => {
    return activeModule === target || aliases.includes(activeModule);
  };

  return (
    <aside 
      id="main-sidebar"
      className="w-14 bg-emerald-950 flex flex-col items-center py-3 gap-3 text-white flex-shrink-0 z-40 border-r border-emerald-900 shadow-md select-none hidden md:flex"
    >
      {/* Brand Icon Logo */}
      <div 
        onClick={() => onSelectModule('cliente_registro')}
        className="w-9 h-9 bg-white rounded-xl flex items-center justify-center mb-1 shadow-sm cursor-pointer hover:scale-105 transition-transform"
        title="EnZaaladeria - Inicio"
      >
        <span className="text-lg">🥗</span>
      </div>

      {/* Module Icons List */}
      <div className="flex flex-col gap-2">
        
        {/* Pág 1: Registro & Mapa */}
        <button
          id="sidebar-nav-cliente-registro"
          onClick={() => onSelectModule('cliente_registro')}
          title="Pág 1: Registro de Cliente & Ubicación"
          className={`p-2 rounded-lg cursor-pointer transition-all ${
            isModuleActive('cliente_registro')
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <UserPlus className="w-4 h-4" />
        </button>

        {/* Pág 2: Captura de Pedidos (POS) */}
        <button
          id="sidebar-nav-pos"
          onClick={() => onSelectModule('pedido_captura')}
          title="Pág 2: Captura de Pedidos & Ensaladas"
          className={`p-2 rounded-lg cursor-pointer transition-all ${
            isModuleActive('pedido_captura', ['pos'])
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
        </button>

        {/* Pág 3: KDS Cocina en Vivo */}
        <button
          id="sidebar-nav-kds"
          onClick={() => onSelectModule('cocina_kds')}
          title="Pág 3: Cocina en Vivo (KDS)"
          className={`p-2 rounded-lg cursor-pointer transition-all relative ${
            isModuleActive('cocina_kds', ['kds'])
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          {kdsCount > 0 && (
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 text-stone-950 font-bold text-[8px] flex items-center justify-center animate-pulse">
              {kdsCount > 9 ? '9+' : kdsCount}
            </span>
          )}
        </button>

        {/* Pág 4: Alerta de Insumos y Stock */}
        <button
          id="sidebar-nav-stock"
          onClick={() => onSelectModule('insumos_stock')}
          title="Pág 4: Alerta de Insumos & Stock en Vivo"
          className={`p-2 rounded-lg cursor-pointer transition-all relative ${
            isModuleActive('insumos_stock', ['inventory'])
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          {lowStockCount > 0 && (
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 text-white font-bold text-[8px] flex items-center justify-center animate-bounce">
              !
            </span>
          )}
        </button>

        {/* Pág 5: Menú, Toppings & Gramajes */}
        <button
          id="sidebar-nav-menu"
          onClick={() => onSelectModule('menu_recetas')}
          title="Pág 5: Menú, Toppings, Gramajes & Escandallos"
          className={`p-2 rounded-lg cursor-pointer transition-all ${
            isModuleActive('menu_recetas')
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
        </button>

        {/* Pág 6: Historial & Reportes */}
        <button
          id="sidebar-nav-reports"
          onClick={() => onSelectModule('historial_pedidos')}
          title="Pág 6: Historial & Monitoreo de Pedidos"
          className={`p-2 rounded-lg cursor-pointer transition-all ${
            isModuleActive('historial_pedidos', ['reports'])
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
        </button>

        {/* Pág 7: Logística & Reparto */}
        <button
          id="sidebar-nav-delivery"
          onClick={() => onSelectModule('logistica_rutas')}
          title="Pág 7: Logística, Despacho & Rutas"
          className={`p-2 rounded-lg cursor-pointer transition-all relative ${
            isModuleActive('logistica_rutas', ['delivery'])
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <Bike className="w-4 h-4" />
          {deliveryCount > 0 && (
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-blue-400 text-stone-950 font-bold text-[8px] flex items-center justify-center">
              {deliveryCount > 9 ? '9+' : deliveryCount}
            </span>
          )}
        </button>

        {/* Pág 8: Base de Datos de Clientes */}
        <button
          id="sidebar-nav-customers"
          onClick={() => onSelectModule('base_clientes')}
          title="Pág 8: Base de Datos de Clientes (Directorio)"
          className={`p-2 rounded-lg cursor-pointer transition-all ${
            isModuleActive('base_clientes')
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-emerald-300 hover:bg-emerald-900 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
        </button>

      </div>

      {/* Bottom Info / Help icon */}
      <div className="mt-auto flex flex-col gap-2">
        <div 
          title="EnZaaladeria Cloud System | Oaxaca"
          className="p-1.5 text-emerald-400/80 hover:text-white hover:bg-emerald-900 rounded-lg cursor-pointer text-xs flex items-center justify-center transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
        </div>
      </div>
    </aside>
  );
};

