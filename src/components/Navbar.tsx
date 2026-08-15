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
  MapPin, 
  Volume2, 
  VolumeX, 
  Wifi, 
  WifiOff, 
  Clock,
  Layers,
  Sparkles
} from 'lucide-react';
import { ActiveModule, AppModule, Branch, Order, Ingredient } from '../types';
import { soundManager } from '../services/audio';

export type { AppModule };

export interface NavbarProps {
  activeModule: ActiveModule;
  setActiveModule?: (m: ActiveModule) => void;
  onSelectModule?: (m: ActiveModule) => void;
  branches: Branch[];
  selectedBranchId?: string;
  setSelectedBranchId?: (id: string) => void;
  activeBranch?: Branch | null;
  onSelectBranch?: (b: Branch) => void;
  sseConnected?: boolean;
  isConnected?: boolean;
  orders?: Order[];
  ingredients?: Ingredient[];
  soundEnabled?: boolean;
  isAudioEnabled?: boolean;
  setSoundEnabled?: (enabled: boolean) => void;
  onToggleAudio?: () => void;
  kdsCount?: number;
  deliveryCount?: number;
  lowStockCount?: number;
}

// Canonical definition of the 8 pages/tabs requested by the user
export interface HorizontalNavTab {
  id: ActiveModule;
  aliases: ActiveModule[];
  number: number;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  getBadge?: (kitchen: number, delivery: number, lowStock: number) => number;
  badgeColor?: string;
}

export const HORIZONTAL_TABS: HorizontalNavTab[] = [
  {
    id: 'cliente_registro',
    aliases: ['cliente_registro'],
    number: 1,
    label: 'Registro & Ubicación',
    shortLabel: 'Pág 1: Registro',
    icon: UserPlus,
  },
  {
    id: 'pedido_captura',
    aliases: ['pedido_captura', 'pos'],
    number: 2,
    label: 'Captura de Pedidos',
    shortLabel: 'Pág 2: Pedidos',
    icon: ShoppingBag,
  },
  {
    id: 'cocina_kds',
    aliases: ['cocina_kds', 'kds'],
    number: 3,
    label: 'Cocina en Vivo',
    shortLabel: 'Pág 3: Cocina KDS',
    icon: UtensilsCrossed,
    getBadge: (kitchen) => kitchen,
    badgeColor: 'bg-amber-400 text-stone-950',
  },
  {
    id: 'insumos_stock',
    aliases: ['insumos_stock', 'inventory'],
    number: 4,
    label: 'Alerta de Insumos',
    shortLabel: 'Pág 4: Stock',
    icon: ShieldAlert,
    getBadge: (_, __, lowStock) => lowStock,
    badgeColor: 'bg-rose-500 text-white',
  },
  {
    id: 'menu_recetas',
    aliases: ['menu_recetas'],
    number: 5,
    label: 'Menú & Gramajes',
    shortLabel: 'Pág 5: Menú',
    icon: BookOpen,
  },
  {
    id: 'historial_pedidos',
    aliases: ['historial_pedidos', 'reports'],
    number: 6,
    label: 'Historial & Métricas',
    shortLabel: 'Pág 6: Historial',
    icon: BarChart3,
  },
  {
    id: 'logistica_rutas',
    aliases: ['logistica_rutas', 'delivery'],
    number: 7,
    label: 'Logística & Rutas',
    shortLabel: 'Pág 7: Rutas',
    icon: Bike,
    getBadge: (_, delivery) => delivery,
    badgeColor: 'bg-blue-500 text-white',
  },
  {
    id: 'base_clientes',
    aliases: ['base_clientes'],
    number: 8,
    label: 'Base de Usuarios',
    shortLabel: 'Pág 8: Clientes',
    icon: Users,
  },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeModule,
  setActiveModule,
  onSelectModule,
  branches,
  selectedBranchId,
  setSelectedBranchId,
  activeBranch,
  onSelectBranch,
  sseConnected,
  isConnected,
  orders = [],
  ingredients = [],
  soundEnabled,
  isAudioEnabled,
  setSoundEnabled,
  onToggleAudio,
  kdsCount: directKdsCount,
  deliveryCount: directDeliveryCount,
  lowStockCount: directLowStockCount,
}) => {
  const currentBranch = activeBranch || branches.find((b) => b.id === selectedBranchId) || branches[0];
  const branchId = currentBranch?.id || '';

  // Calculated counters
  const branchOrders = orders.filter((o) => o.branchId === branchId);
  const kitchenCount = directKdsCount !== undefined ? directKdsCount : branchOrders.filter((o) => o.status === 'pendiente' || o.status === 'en_cocina').length;
  const deliveryCount = directDeliveryCount !== undefined ? directDeliveryCount : branchOrders.filter((o) => o.status === 'en_ruta' || (o.deliveryType === 'domicilio' && o.status === 'listo')).length;
  const lowStockCount = directLowStockCount !== undefined ? directLowStockCount : ingredients.filter((i) => i.stock <= i.minStock).length;

  const isLive = isConnected !== undefined ? isConnected : !!sseConnected;
  const isSoundOn = isAudioEnabled !== undefined ? isAudioEnabled : (soundEnabled !== undefined ? soundEnabled : true);

  const todaySales = branchOrders
    .filter((o) => o.status !== 'cancelado')
    .reduce((acc, curr) => acc + curr.total, 0);

  const handleModuleSelect = (m: ActiveModule) => {
    setActiveModule?.(m);
    onSelectModule?.(m);
    soundManager.playStatusTone();
  };

  const handleBranchChange = (newId: string) => {
    setSelectedBranchId?.(newId);
    const targetBranch = branches.find((b) => b.id === newId);
    if (targetBranch) onSelectBranch?.(targetBranch);
    soundManager.playStatusTone();
  };

  const toggleSound = () => {
    if (onToggleAudio) {
      onToggleAudio();
    } else {
      const next = !isSoundOn;
      soundManager.setSoundEnabled(next);
      setSoundEnabled?.(next);
      if (next) soundManager.playSuccessTone();
    }
  };

  // Check if a tab is currently active (supporting legacy aliases)
  const isTabActive = (tab: HorizontalNavTab) => {
    return tab.id === activeModule || tab.aliases.includes(activeModule);
  };

  return (
    <header id="main-navbar" className="bg-white border-b border-slate-200 flex flex-col flex-shrink-0 z-30 shadow-xs">
      
      {/* Top Bar Row: Branding, Branch Switcher & System Indicators */}
      <div className="h-13 px-3 sm:px-6 flex items-center justify-between border-b border-slate-100">
        
        {/* Brand & Branch Switcher Pill */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xl p-1 bg-emerald-100 rounded-lg">🥗</span>
            <div>
              <h1 className="text-sm sm:text-base font-black text-emerald-900 tracking-tight leading-none">
                EnZaaladeria
              </h1>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mt-0.5">
                POS & ERP Oaxaca
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden sm:block mx-1" />

          {/* Branch Switcher Pill */}
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold border border-slate-200 shadow-inner">
            {branches.map((b) => (
              <button
                key={b.id}
                id={`branch-btn-${b.id}`}
                onClick={() => handleBranchChange(b.id)}
                className={`px-2.5 py-1 rounded-md transition-all text-xs font-semibold flex items-center gap-1 ${
                  b.id === branchId
                    ? 'bg-white shadow-xs text-emerald-800 font-bold'
                    : 'text-slate-500 hover:text-emerald-700'
                }`}
              >
                <MapPin className="w-3 h-3 text-emerald-600" />
                <span>{b.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right side: Live stats & system status */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Quick Sales Badge */}
          <div className="hidden md:flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg text-xs">
            <span className="text-slate-400 font-medium text-[11px]">Ventas:</span>
            <span className="font-bold text-emerald-700 font-mono">
              ${todaySales.toLocaleString('es-MX')} MXN
            </span>
          </div>

          {/* Sound Toggle */}
          <button
            id="sound-toggle-btn"
            onClick={toggleSound}
            title={isSoundOn ? 'Alertas sonoras activadas' : 'Alertas sonoras silenciadas'}
            className={`p-1.5 rounded-lg border transition-colors ${
              isSoundOn
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600'
            }`}
          >
            {isSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {/* Real-time SSE badge */}
          <div 
            className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200/60 px-2.5 py-1 rounded-full"
            title={isLive ? 'Sincronización multi-dispositivo en vivo activa' : 'Reconectando sincronización...'}
          >
            <div className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider hidden sm:inline">
              {isLive ? 'En Vivo' : 'Offline'}
            </span>
          </div>

          {/* Shift / Operator Info */}
          <div className="text-right hidden lg:block border-l border-slate-200 pl-2.5">
            <p className="text-[11px] font-bold leading-none text-slate-800">Turno Vespertino</p>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">Op: Alejandra M.</p>
          </div>

        </div>
      </div>

      {/* Row 2: Horizontal Menu Tabs Bar (Menú Horizontal Superior con Pestañas) */}
      <nav 
        id="horizontal-pages-tabs-nav"
        aria-label="Navegación de Páginas"
        className="bg-slate-50/90 backdrop-blur-xs px-2 sm:px-4 py-1.5 flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100"
      >
        {HORIZONTAL_TABS.map((tab) => {
          const active = isTabActive(tab);
          const Icon = tab.icon;
          const badgeValue = tab.getBadge ? tab.getBadge(kitchenCount, deliveryCount, lowStockCount) : 0;

          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => handleModuleSelect(tab.id)}
              className={`group flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap relative cursor-pointer ${
                active
                  ? 'bg-emerald-800 text-white shadow-sm ring-1 ring-emerald-950 font-bold'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300'
              }`}
            >
              {/* Tab Number Badge */}
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center font-bold text-[10px] font-mono leading-none ${
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-800'
                }`}
              >
                {tab.number}
              </span>

              {/* Tab Icon */}
              <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${active ? 'text-white' : 'text-emerald-700'}`} />

              {/* Tab Label */}
              <span className="leading-tight">
                {tab.label}
              </span>

              {/* Dynamic Notification Badge */}
              {badgeValue > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.2 rounded-full font-mono font-black text-[9px] leading-none ${
                    tab.badgeColor || 'bg-amber-400 text-slate-950'
                  } ${active ? 'ring-1 ring-white' : ''}`}
                >
                  {badgeValue > 99 ? '99+' : badgeValue}
                </span>
              )}
            </button>
          );
        })}
      </nav>

    </header>
  );
};

