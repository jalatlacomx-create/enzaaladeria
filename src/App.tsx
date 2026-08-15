import React, { useState, useEffect, useCallback } from 'react';
import { 
  Navbar, 
  AppModule 
} from './components/Navbar';
import { Sidebar } from './components/Sidebar';

// 8 Dedicated Page Modules
import { CustomerRegistrationModule } from './components/customers/CustomerRegistrationModule';
import { PosModule } from './components/pos/PosModule';
import { KitchenModule } from './components/kds/KitchenModule';
import { StockAlertsModule } from './components/inventory/StockAlertsModule';
import { MenuRecipesModule } from './components/menu/MenuRecipesModule';
import { ReportsModule } from './components/reports/ReportsModule';
import { DeliveryModule } from './components/delivery/DeliveryModule';
import { CustomerDatabaseModule } from './components/customers/CustomerDatabaseModule';

import { ThermalTicketModal } from './components/pos/ThermalTicket';

import { 
  Branch, 
  Customer, 
  DishRecipe,
  Ingredient, 
  Order, 
  OrderStatus,
  ActiveModule,
  SSEEventPayload 
} from './types';
import { api, setupSSE } from './services/api';
import { soundManager } from './services/audio';

export default function App() {
  // State: Branches & Active Branch
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranch, setActiveBranch] = useState<Branch | null>(null);

  // Active Module tab (Páginas 1 a 8)
  const [activeModule, setActiveModule] = useState<ActiveModule>('cliente_registro');

  // Real-time server connection state
  const [isConnected, setIsConnected] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);

  // Main Data States
  const [orders, setOrders] = useState<Order[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [recipes, setRecipes] = useState<DishRecipe[]>([]);
  const [selectedCustomerForOrder, setSelectedCustomerForOrder] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Floating Ticket Modal
  const [ticketModalOrder, setTicketModalOrder] = useState<Order | null>(null);

  // Real-time Toast Notifications
  const [toastMessage, setToastMessage] = useState<{ id: string; text: string; type: 'success' | 'info' | 'alert' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'alert' = 'info') => {
    const id = Math.random().toString();
    setToastMessage({ id, text, type });
    setTimeout(() => {
      setToastMessage((cur) => (cur?.id === id ? null : cur));
    }, 4500);
  };

  // Initial Fetch of Data
  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      const [fetchedBranches, fetchedOrders, fetchedIngredients, fetchedCustomers, fetchedRecipes] = await Promise.all([
        api.getBranches(),
        api.getOrders(),
        api.getIngredients(),
        api.getCustomers(),
        api.getRecipes().catch(() => []),
      ]);

      setBranches(fetchedBranches);
      if (fetchedBranches.length > 0) {
        setActiveBranch(fetchedBranches[0]);
      }
      setOrders(fetchedOrders);
      setIngredients(fetchedIngredients);
      setCustomers(fetchedCustomers);
      setRecipes(fetchedRecipes);
      if (fetchedCustomers.length > 0) {
        setSelectedCustomerForOrder(fetchedCustomers[0]);
      }
    } catch (err) {
      console.error('Error fetching initial POS data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // SSE Event Handler
  const handleSSEEvent = useCallback((event: SSEEventPayload) => {
    switch (event.type) {
      case 'ORDER_CREATED': {
        const newOrder = event.data as Order;
        setOrders((prev) => {
          if (prev.some((o) => o.id === newOrder.id)) return prev;
          return [newOrder, ...prev];
        });

        // Trigger sound & notification
        soundManager.playNewOrderChime();
        showToast(`🔔 Nueva Comanda ${newOrder.folio} (${newOrder.customer.name}) recibida`, 'success');
        break;
      }

      case 'ORDER_STATUS_UPDATED': {
        const updated = event.data as Order;
        setOrders((prev) =>
          prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
        );

        if (updated.status === 'listo') {
          soundManager.playStatusTone();
          showToast(`✅ Comanda ${updated.folio} lista en mostrador`, 'info');
        } else if (updated.status === 'en_ruta') {
          soundManager.playStatusTone();
          showToast(`🛵 Comanda ${updated.folio} en ruta de reparto`, 'info');
        }
        break;
      }

      case 'STOCK_ADJUSTED':
      case 'INGREDIENT_UPDATED': {
        const updatedIng = event.data as Ingredient;
        setIngredients((prev) =>
          prev.map((i) => (i.id === updatedIng.id ? updatedIng : i))
        );
        break;
      }

      default:
        break;
    }
  }, []);

  // Connect SSE
  useEffect(() => {
    const cleanup = setupSSE(
      handleSSEEvent,
      () => setIsConnected(true),
      () => setIsConnected(false)
    );
    return () => cleanup();
  }, [handleSSEEvent]);

  // Order creation from POS
  const handleOrderCreated = (newOrder: Order) => {
    setOrders((prev) => {
      if (prev.some((o) => o.id === newOrder.id)) return prev;
      return [newOrder, ...prev];
    });
    showToast(`Comanda ${newOrder.folio} generada exitosamente`, 'success');
  };

  // Order status update
  const handleOrderStatusUpdate = (orderId: string, status: OrderStatus, driverName?: string, driverPhone?: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              deliveryInfo: o.deliveryInfo
                ? { ...o.deliveryInfo, driverName: driverName || o.deliveryInfo.driverName, driverPhone: driverPhone || o.deliveryInfo.driverPhone }
                : undefined,
            }
          : o
      )
    );
  };

  // Audio Toggle
  const toggleAudio = () => {
    const next = !isAudioEnabled;
    setIsAudioEnabled(next);
    soundManager.setEnabled(next);
    if (next) soundManager.playSuccessTone();
  };

  // Pending KDS orders counter for Active Branch
  const kdsCount = activeBranch
    ? orders.filter(
        (o) => o.branchId === activeBranch.id && (o.status === 'pendiente' || o.status === 'en_cocina')
      ).length
    : 0;

  // Active deliveries counter for Active Branch
  const deliveryCount = activeBranch
    ? orders.filter(
        (o) => o.branchId === activeBranch.id && o.deliveryType === 'domicilio' && (o.status === 'listo' || o.status === 'en_ruta')
      ).length
    : 0;

  // Critical stock counter
  const lowStockCount = ingredients.filter((i) => i.stock <= i.minStock).length;

  if (isLoading || !activeBranch) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center text-slate-800 space-y-4 font-sans">
        <div className="w-14 h-14 rounded-2xl bg-emerald-700 flex items-center justify-center text-3xl shadow-lg animate-bounce text-white">
          🥗
        </div>
        <div className="text-center space-y-1">
          <h2 className="text-base font-bold text-emerald-800">EnZaaladeria POS & ERP</h2>
          <p className="text-xs text-slate-500">Iniciando sistema de alta densidad en tiempo real...</p>
        </div>
      </div>
    );
  }

  return (
    <div id="enzaaladeria-app-root" className="flex h-screen w-full bg-slate-100 text-slate-800 font-sans overflow-hidden">
      
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed top-24 right-4 z-50 animate-bounce">
          <div
            className={`px-4 py-2 rounded-lg text-xs font-bold shadow-lg flex items-center gap-2 border ${
              toastMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : toastMessage.type === 'alert'
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-blue-50 border-blue-300 text-blue-800'
            }`}
          >
            <span>{toastMessage.text}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-slate-700 ml-2 text-xs"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* High Density Left Sidebar Shortcuts */}
      <Sidebar
        activeModule={activeModule}
        onSelectModule={(m) => {
          setActiveModule(m);
          soundManager.playStatusTone();
        }}
        kdsCount={kdsCount}
        deliveryCount={deliveryCount}
        lowStockCount={lowStockCount}
      />

      {/* Main Container */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-100">
        
        {/* Top Header Navbar with Horizontal Menu Tabs Bar */}
        <Navbar
          branches={branches}
          activeBranch={activeBranch}
          onSelectBranch={(b) => {
            setActiveBranch(b);
            soundManager.playStatusTone();
          }}
          activeModule={activeModule}
          onSelectModule={(m) => {
            setActiveModule(m);
            soundManager.playStatusTone();
          }}
          kdsCount={kdsCount}
          deliveryCount={deliveryCount}
          lowStockCount={lowStockCount}
          isConnected={isConnected}
          isAudioEnabled={isAudioEnabled}
          onToggleAudio={toggleAudio}
          orders={orders}
          ingredients={ingredients}
        />

        {/* Dynamic Module Content View across the 8 Pages */}
        <section className="flex-1 overflow-y-auto p-3 sm:p-4">
          
          {/* Pág 1: Registro de Usuario & Ubicación en Mapa */}
          {activeModule === 'cliente_registro' && (
            <CustomerRegistrationModule
              branch={activeBranch}
              customers={customers}
              setCustomers={setCustomers}
              selectedCustomer={selectedCustomerForOrder}
              onSelectCustomer={(c) => setSelectedCustomerForOrder(c)}
              onNavigateToModule={(m) => {
                setActiveModule(m);
                soundManager.playStatusTone();
              }}
            />
          )}

          {/* Pág 2: Captura de Pedido & Ensaladas */}
          {(activeModule === 'pedido_captura' || activeModule === 'pos') && (
            <PosModule
              branch={activeBranch}
              customers={customers}
              setCustomers={setCustomers}
              ingredients={ingredients}
              orders={orders}
              onOrderCreated={handleOrderCreated}
            />
          )}

          {/* Pág 3: Cocina en Vivo (KDS) */}
          {(activeModule === 'cocina_kds' || activeModule === 'kds') && (
            <KitchenModule
              branch={activeBranch}
              orders={orders}
              onOrderStatusUpdate={handleOrderStatusUpdate}
              onOpenTicket={(ord) => setTicketModalOrder(ord)}
            />
          )}

          {/* Pág 4: Alerta de Insumos y Stock en Tiempo Real */}
          {(activeModule === 'insumos_stock' || activeModule === 'inventory') && (
            <StockAlertsModule
              branch={activeBranch}
              ingredients={ingredients}
              setIngredients={setIngredients}
            />
          )}

          {/* Pág 5: Menú, Toppings, Gramajes & Escandallos */}
          {activeModule === 'menu_recetas' && (
            <MenuRecipesModule
              branch={activeBranch}
              ingredients={ingredients}
              setIngredients={setIngredients}
              recipes={recipes}
              setRecipes={setRecipes}
            />
          )}

          {/* Pág 6: Historial, Métricas y Monitoreo */}
          {(activeModule === 'historial_pedidos' || activeModule === 'reports') && (
            <ReportsModule
              branch={activeBranch}
              orders={orders}
              ingredients={ingredients}
              onOpenTicket={(ord) => setTicketModalOrder(ord)}
            />
          )}

          {/* Pág 7: Logística, Despacho & Rutas */}
          {(activeModule === 'logistica_rutas' || activeModule === 'delivery') && (
            <DeliveryModule
              branch={activeBranch}
              orders={orders}
              onOrderStatusUpdate={handleOrderStatusUpdate}
              onOpenTicket={(ord) => setTicketModalOrder(ord)}
            />
          )}

          {/* Pág 8: Base de Datos de Usuarios (Directorio) */}
          {activeModule === 'base_clientes' && (
            <CustomerDatabaseModule
              branch={activeBranch}
              customers={customers}
              setCustomers={setCustomers}
              onSelectCustomerForOrder={(c) => {
                setSelectedCustomerForOrder(c);
                setActiveModule('pedido_captura');
                soundManager.playSuccessTone();
              }}
              onNavigateToModule={(m) => {
                setActiveModule(m);
                soundManager.playStatusTone();
              }}
            />
          )}

        </section>
      </main>

      {/* Global Thermal Ticket Modal */}
      {ticketModalOrder && (
        <ThermalTicketModal
          isOpen={true}
          onClose={() => setTicketModalOrder(null)}
          order={ticketModalOrder}
          branch={activeBranch}
        />
      )}

    </div>
  );
}

