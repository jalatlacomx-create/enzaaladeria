import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  UserPlus, 
  Trash2, 
  ShoppingBag, 
  Sparkles, 
  MapPin, 
  CreditCard, 
  Phone, 
  ArrowRight, 
  UtensilsCrossed, 
  Clock, 
  Printer, 
  Share2, 
  Check, 
  SlidersHorizontal,
  Flame,
  Star,
  ShieldAlert
} from 'lucide-react';
import { 
  Branch, 
  Customer, 
  CustomerAddress, 
  Ingredient, 
  Order, 
  OrderItem 
} from '../../types';
import { PRESET_BOWLS, PresetBowl } from '../../data/saladConfigs';
import { SaladBuilderModal } from './SaladBuilderModal';
import { CheckoutModal } from './CheckoutModal';
import { DeliveryMapModal } from '../map/DeliveryMapModal';
import { ThermalTicketModal } from './ThermalTicket';
import { AllergiesModal } from './AllergiesModal';
import { soundManager } from '../../services/audio';

interface PosModuleProps {
  branch: Branch;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  ingredients: Ingredient[];
  orders: Order[];
  onOrderCreated: (order: Order) => void;
}

export const PosModule: React.FC<PosModuleProps> = ({
  branch,
  customers,
  setCustomers,
  ingredients,
  orders,
  onOrderCreated,
}) => {
  // Cart state
  const [cartItems, setCartItems] = useState<OrderItem[]>([]);
  
  // Order Allergies state
  const [orderAllergies, setOrderAllergies] = useState<string[]>([]);
  const [orderAllergyNotes, setOrderAllergyNotes] = useState<string>('');
  const [isOrderAllergiesOpen, setIsOrderAllergiesOpen] = useState(false);

  // Selected Customer
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(customers[0] || null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustNotes, setNewCustNotes] = useState('');

  // Modals state
  const [isSaladBuilderOpen, setIsSaladBuilderOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [selectedOrderForTicket, setSelectedOrderForTicket] = useState<Order | null>(null);

  // Delivery details
  const [deliveryAddress, setDeliveryAddress] = useState<CustomerAddress | null>(
    selectedCustomer?.addresses?.[0] || null
  );
  const [distanceKm, setDistanceKm] = useState(1.8);
  const [estimatedMinutes, setEstimatedMinutes] = useState(20);
  const [deliveryFee, setDeliveryFee] = useState(branch.deliveryBaseFee);

  // Filter category for menu
  const [menuFilter, setMenuFilter] = useState<'all' | 'bowls' | 'drinks' | 'desserts'>('all');

  // Filtered customers for autocomplete
  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers.slice(0, 5);
    const q = customerSearch.toLowerCase();
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [customers, customerSearch]);

  // Add Item to Cart
  const handleAddToCart = (item: OrderItem) => {
    soundManager.playSuccessTone();
    setCartItems((prev) => {
      // If it's a standard drink or dessert, we can group quantity
      if (item.type === 'drink' || item.type === 'dessert') {
        const existingIdx = prev.findIndex((p) => p.name === item.name);
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx].quantity += item.quantity;
          return updated;
        }
      }
      return [...prev, item];
    });
  };

  // Add Preset Bowl directly
  const handleAddPresetBowl = (preset: PresetBowl) => {
    // Collect ingredients for deduction
    const deductions: { ingredientId: string; amount: number }[] = [];
    const allNames = [...preset.bases, ...preset.proteins, ...preset.standards, ...preset.premiums, ...preset.dressings];
    
    allNames.forEach((name) => {
      const ing = ingredients.find((i) => i.name.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(i.name.toLowerCase()));
      if (ing) {
        deductions.push({ ingredientId: ing.id, amount: ing.portionSize });
      }
    });

    const item: OrderItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      type: 'salad',
      name: preset.name,
      details: `${preset.size} | ${preset.description}`,
      price: preset.price,
      quantity: 1,
      ingredientDeductions: deductions,
    };

    handleAddToCart(item);
  };

  // Add Drink/Dessert item
  const handleAddDirectItem = (ing: Ingredient) => {
    const item: OrderItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      type: ing.category === 'drink' ? 'drink' : 'dessert',
      name: ing.name,
      details: ing.category === 'drink' ? 'Bebida fresca artesanal' : 'Postre saludable',
      price: ing.extraPrice || 35,
      quantity: 1,
      ingredientDeductions: [{ ingredientId: ing.id, amount: 1 }],
    };
    handleAddToCart(item);
  };

  // Cart quantity manipulation
  const updateCartItemQuantity = (index: number, delta: number) => {
    setCartItems((prev) => {
      const updated = [...prev];
      const newQty = updated[index].quantity + delta;
      if (newQty <= 0) {
        return updated.filter((_, idx) => idx !== index);
      }
      updated[index].quantity = newQty;
      return updated;
    });
  };

  const removeCartItem = (index: number) => {
    setCartItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Create new customer quick action
  const handleSaveNewCustomer = () => {
    if (!newCustName.trim() || !newCustPhone.trim()) return;
    const newCust: Customer = {
      id: `cust-${Date.now()}`,
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      notes: newCustNotes.trim(),
      addresses: [],
      totalOrders: 0,
    };
    setCustomers((prev) => [newCust, ...prev]);
    setSelectedCustomer(newCust);
    setShowNewCustomerForm(false);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustNotes('');
    soundManager.playSuccessTone();
  };

  // Subtotal of cart
  const cartSubtotal = cartItems.reduce((acc, it) => acc + it.price * it.quantity, 0);

  // Menu items lists
  const drinksList = ingredients.filter((i) => i.category === 'drink');
  const dessertsList = ingredients.filter((i) => i.category === 'dessert');

  return (
    <div id="pos-module-container" className="max-w-7xl mx-auto space-y-4">
      
      {/* Top Bar: Customer Selector & Quick Add */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        
        {/* Customer Search / Autocomplete */}
        <div className="relative flex-1 w-full">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 mr-2" />
            <input
              id="customer-search-input"
              type="text"
              placeholder="Buscar cliente por nombre o teléfono (ej. 951 123 4567)..."
              value={customerSearch}
              onChange={(e) => {
                setCustomerSearch(e.target.value);
                setShowCustomerDropdown(true);
              }}
              onFocus={() => setShowCustomerDropdown(true)}
              className="bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none w-full"
            />
            {selectedCustomer && (
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md whitespace-nowrap ml-2">
                ✓ {selectedCustomer.name.split(' ')[0]}
              </span>
            )}
          </div>

          {/* Dropdown list */}
          {showCustomerDropdown && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-56 overflow-y-auto">
              <div className="p-2 border-b border-slate-100 bg-slate-50 flex justify-between items-center text-[11px] text-slate-500 font-bold uppercase">
                <span>Clientes Encontrados</span>
                <button
                  onClick={() => setShowCustomerDropdown(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  Cerrar
                </button>
              </div>

              {filteredCustomers.map((cust) => (
                <div
                  key={cust.id}
                  onClick={() => {
                    setSelectedCustomer(cust);
                    setDeliveryAddress(cust.addresses?.[0] || null);
                    setShowCustomerDropdown(false);
                    setCustomerSearch('');
                  }}
                  className="px-3.5 py-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-0 cursor-pointer flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <span>{cust.name}</span>
                      {cust.totalOrders > 5 && (
                        <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded border border-amber-300 font-semibold">
                          VIP
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">{cust.phone}</div>
                    {cust.addresses?.[0] && (
                      <div className="text-[10px] text-slate-400 line-clamp-1">
                        📍 {cust.addresses[0].street}, {cust.addresses[0].neighborhood}
                      </div>
                    )}
                  </div>

                  <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded font-bold border border-emerald-200/60">
                    {cust.totalOrders} pedidos
                  </span>
                </div>
              ))}

              <div
                onClick={() => {
                  setShowCustomerDropdown(false);
                  setShowNewCustomerForm(true);
                }}
                className="p-2.5 text-center text-xs font-bold text-emerald-700 hover:bg-emerald-50 cursor-pointer flex items-center justify-center gap-1.5 border-t border-slate-100"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Registrar Nuevo Cliente</span>
              </div>
            </div>
          )}
        </div>

        {/* Selected Customer Card or Quick Add Button */}
        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          {selectedCustomer ? (
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                {selectedCustomer.name.charAt(0)}
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-800 line-clamp-1">{selectedCustomer.name}</div>
                <div className="text-[10px] text-slate-400">{selectedCustomer.phone}</div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-[10px] text-slate-400 hover:text-rose-600 ml-1 font-bold"
                title="Cambiar cliente"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewCustomerForm(true)}
              className="px-3 py-2 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <UserPlus className="w-4 h-4 text-emerald-600" />
              <span>Nuevo Cliente</span>
            </button>
          )}

          {/* Open Leaflet Map Directly */}
          <button
            id="open-leaflet-map-btn"
            onClick={() => setIsMapModalOpen(true)}
            className="px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center gap-1.5 transition-all"
          >
            <MapPin className="w-4 h-4" />
            <span>Mapa GPS ({deliveryFee > 0 ? `$${deliveryFee}` : 'Fijar'})</span>
          </button>
        </div>

      </div>

      {/* New Customer Form Dialog */}
      {showNewCustomerForm && (
        <div className="bg-white border border-emerald-300 rounded-xl p-4 shadow-sm animate-fade-in space-y-3">
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-600" />
              Registrar Nuevo Cliente en Zaachila / Xoxo
            </h4>
            <button
              onClick={() => setShowNewCustomerForm(false)}
              className="text-slate-400 hover:text-slate-700 text-xs font-semibold"
            >
              ✕ Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              placeholder="Nombre Completo *"
              value={newCustName}
              onChange={(e) => setNewCustName(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
            <input
              type="tel"
              placeholder="Teléfono WhatsApp (10 dígitos) *"
              value={newCustPhone}
              onChange={(e) => setNewCustPhone(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
            <input
              type="text"
              placeholder="Notas / Preferencias (ej. Sin picante)"
              value={newCustNotes}
              onChange={(e) => setNewCustNotes(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={handleSaveNewCustomer}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-colors"
            >
              Guardar y Asignar al Pedido
            </button>
          </div>
        </div>
      )}

      {/* Main POS Grid: Left Menu Catalog + Right Order Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* LEFT COLUMN: Menu & Customizer (Col 8) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Hero Custom Salad Builder Launcher Card */}
          <div
            id="launch-salad-builder-hero"
            onClick={() => setIsSaladBuilderOpen(true)}
            className="bg-emerald-900 border border-emerald-800 hover:border-emerald-700 rounded-xl p-4 sm:p-4.5 shadow-sm cursor-pointer transition-all hover:scale-[1.005] flex flex-col sm:flex-row items-center justify-between gap-4 text-white group"
          >
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-2xl shadow-sm text-emerald-800 group-hover:rotate-6 transition-transform shrink-0">
                🥗
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-white tracking-tight">
                    Crear Ensalada o Bowl Personalizado
                  </span>
                  <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded font-bold uppercase">
                    Paso a Paso
                  </span>
                </div>
                <p className="text-xs text-emerald-100 mt-0.5 max-w-lg leading-relaxed">
                  Elige tamaño, bases frescas, proteínas (pollo grill, quesillo asado, salmón), toppings gourmet y aderezos artesanales.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold bg-emerald-700 text-white px-3 py-1.5 rounded-lg group-hover:bg-emerald-600 transition-colors flex items-center gap-1">
                <span>Personalizar</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Menu Category Filter Pills */}
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-2 shadow-sm">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {[
                { key: 'all', label: 'Todo el Menú' },
                { key: 'bowls', label: 'Bowls de la Casa' },
                { key: 'drinks', label: 'Bebidas Naturales' },
                { key: 'desserts', label: 'Postres Fit' },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={() => setMenuFilter(f.key as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    menuFilter === f.key
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <span className="text-[11px] font-semibold text-slate-400 hidden sm:block">
              {branch.name}
            </span>
          </div>

          {/* Preset Signature Bowls Grid */}
          {(menuFilter === 'all' || menuFilter === 'bowls') && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  Bowls & Wraps Especiales de la Casa (1-Click)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PRESET_BOWLS.map((bowl) => (
                  <div
                    key={bowl.id}
                    onClick={() => handleAddPresetBowl(bowl)}
                    className="bg-white border border-slate-200 hover:border-emerald-500 rounded-xl p-3.5 shadow-sm hover:shadow transition-all cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{bowl.imageEmoji}</span>
                          <div>
                            <h5 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                              {bowl.name}
                            </h5>
                            <span className="text-[10px] text-emerald-600 font-semibold">
                              {bowl.size}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-emerald-800 font-mono bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          ${bowl.price}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        {bowl.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 text-[10px] uppercase font-bold">
                        {bowl.category}
                      </span>
                      <span className="text-emerald-600 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform text-xs">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Agregar</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Drinks & Desserts Grid */}
          {(menuFilter === 'all' || menuFilter === 'drinks' || menuFilter === 'desserts') && (
            <div className="space-y-2.5 pt-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                Bebidas Artesanales & Postres Saludables
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[...drinksList, ...dessertsList].map((ing) => (
                  <div
                    key={ing.id}
                    onClick={() => handleAddDirectItem(ing)}
                    className="bg-white border border-slate-200 hover:border-emerald-500 rounded-xl p-3 shadow-sm hover:shadow transition-all cursor-pointer flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{ing.emoji || '🍹'}</span>
                      <div>
                        <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                          {ing.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {ing.category === 'drink' ? 'Bebida 500ml' : 'Postre Artesanal'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 font-mono">
                        ${ing.extraPrice}
                      </span>
                      <div className="w-6 h-6 rounded-lg bg-slate-100 group-hover:bg-emerald-600 text-slate-600 group-hover:text-white flex items-center justify-center transition-colors">
                        <Plus className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: Order Cart & Checkout (Col 4) */}
        <div className="lg:col-span-4 space-y-4">
          
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col h-full min-h-[500px] justify-between overflow-hidden">
            
            {/* Cart Header */}
            <div>
              <div className="p-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-700" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Comanda Actual ({cartItems.reduce((acc, it) => acc + it.quantity, 0)})
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  {/* Dedicated Order Allergies Button */}
                  <button
                    id="pos-cart-allergies-btn"
                    type="button"
                    onClick={() => setIsOrderAllergiesOpen(true)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                      orderAllergies.length > 0
                        ? 'bg-rose-600 text-white shadow-xs animate-pulse'
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Alergias {orderAllergies.length > 0 ? `(${orderAllergies.length})` : ''}</span>
                  </button>

                  {cartItems.length > 0 && (
                    <button
                      onClick={() => setCartItems([])}
                      className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      Vaciar
                    </button>
                  )}
                </div>
              </div>

              {/* Active Allergies Banner in Cart if any */}
              {orderAllergies.length > 0 && (
                <div className="bg-rose-50 border-b border-rose-200 px-3 py-1.5 flex items-center justify-between text-[11px] text-rose-800">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="font-bold">Alergias:</span>
                    <span>{orderAllergies.join(', ')}</span>
                  </div>
                  <button
                    onClick={() => setIsOrderAllergiesOpen(true)}
                    className="text-rose-600 underline font-bold hover:text-rose-900"
                  >
                    Editar
                  </button>
                </div>
              )}

              {/* Cart Items List */}
              {cartItems.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-xl text-slate-400">
                    🥣
                  </div>
                  <p className="text-xs font-bold text-slate-600">La comanda está vacía</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    Crea una ensalada o selecciona bowls y bebidas del menú
                  </p>
                </div>
              ) : (
                <div className="p-3 space-y-2 max-h-[300px] overflow-y-auto">
                  {cartItems.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <span className="text-xs font-bold text-slate-800 block">
                            {item.name}
                          </span>
                          {item.details && (
                            <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight mt-0.5">
                              {item.details}
                            </p>
                          )}
                          {item.allergies && item.allergies.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {item.allergies.map((alg) => (
                                <span
                                  key={alg}
                                  className="bg-rose-100 text-rose-900 font-bold px-1.5 py-0.2 rounded text-[9px] border border-rose-300"
                                >
                                  ⚠️ {alg}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          onClick={() => removeCartItem(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-1.5 bg-white px-2 py-0.5 rounded border border-slate-200">
                          <button
                            onClick={() => updateCartItemQuantity(idx, -1)}
                            className="text-xs font-bold text-slate-500 hover:text-slate-900 px-1"
                          >
                            -
                          </button>
                          <span className="text-xs font-mono font-bold text-slate-800 min-w-4 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateCartItemQuantity(idx, 1)}
                            className="text-xs font-bold text-slate-500 hover:text-slate-900 px-1"
                          >
                            +
                          </button>
                        </div>

                        {/* Price */}
                        <span className="text-xs font-bold text-emerald-700 font-mono">
                          ${item.price * item.quantity} MXN
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Footer: Summary & Checkout Button */}
            <div className="p-3 border-t border-slate-100 bg-slate-50 space-y-3">
              
              {/* Delivery Info Preview */}
              {deliveryAddress && (
                <div className="bg-white border border-slate-200 px-3 py-2 rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span className="line-clamp-1 text-[11px] font-medium">{deliveryAddress.street}</span>
                  </div>
                  <span className="text-emerald-700 font-mono font-bold shrink-0 text-xs">
                    +${deliveryFee}
                  </span>
                </div>
              )}

              {/* Subtotal Calculation */}
              <div className="bg-white p-2.5 rounded-lg border border-dashed border-slate-300 space-y-1 text-xs">
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Subtotal Comanda</span>
                  <span className="font-mono text-slate-800 font-bold">${cartSubtotal}</span>
                </div>
                <div className="flex justify-between items-baseline font-bold pt-1 border-t border-slate-100">
                  <span className="text-xs text-slate-700">TOTAL:</span>
                  <span className="text-base font-extrabold text-emerald-700 font-mono">
                    ${cartSubtotal} MXN
                  </span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                id="open-checkout-modal-btn"
                disabled={cartItems.length === 0}
                onClick={() => setIsCheckoutOpen(true)}
                className="w-full py-3 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>Cobrar y Enviar a Cocina (${cartSubtotal})</span>
              </button>

            </div>

          </div>

          {/* Quick Orders Stream (Last 3 orders from this branch) */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Últimas Comandas en {branch.code}
            </span>
            <div className="space-y-1.5">
              {orders
                .filter((o) => o.branchId === branch.id)
                .slice(0, 3)
                .map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-lg border border-slate-200"
                  >
                    <div>
                      <span className="font-bold text-slate-800">{ord.folio}</span>
                      <span className="text-[10px] text-slate-500 ml-2">
                        {ord.customer.name.split(' ')[0]}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          ord.status === 'en_cocina'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : ord.status === 'listo'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : ord.status === 'en_ruta'
                            ? 'bg-blue-100 text-blue-800 border border-blue-300'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {ord.status}
                      </span>
                      <button
                        onClick={() => setSelectedOrderForTicket(ord)}
                        className="p-1 text-slate-400 hover:text-slate-800"
                        title="Ver Ticket"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

        </div>

      </div>

      {/* MODALS */}
      <SaladBuilderModal
        isOpen={isSaladBuilderOpen}
        onClose={() => setIsSaladBuilderOpen(false)}
        ingredients={ingredients}
        onAddSaladToCart={handleAddToCart}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        branch={branch}
        customers={customers}
        selectedCustomer={selectedCustomer}
        setSelectedCustomer={setSelectedCustomer}
        onOpenMapModal={() => setIsMapModalOpen(true)}
        deliveryAddress={deliveryAddress}
        deliveryFee={deliveryFee}
        distanceKm={distanceKm}
        estimatedMinutes={estimatedMinutes}
        initialAllergies={orderAllergies}
        initialAllergyNotes={orderAllergyNotes}
        onOrderCompleted={(newOrder) => {
          setIsCheckoutOpen(false);
          setCartItems([]);
          setOrderAllergies([]);
          setOrderAllergyNotes('');
          onOrderCreated(newOrder);
          setSelectedOrderForTicket(newOrder);
        }}
      />

      <DeliveryMapModal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        branch={branch}
        initialAddress={deliveryAddress || undefined}
        onConfirmLocation={({ address, distanceKm: dist, estimatedMinutes: estTime, deliveryFee: fee }) => {
          setDeliveryAddress(address);
          setDistanceKm(dist);
          setEstimatedMinutes(estTime);
          setDeliveryFee(fee);
          soundManager.playSuccessTone();
        }}
      />

      <AllergiesModal
        isOpen={isOrderAllergiesOpen}
        onClose={() => setIsOrderAllergiesOpen(false)}
        selectedAllergies={orderAllergies}
        allergyNotes={orderAllergyNotes}
        onSave={(newAllergies, newNotes) => {
          setOrderAllergies(newAllergies);
          setOrderAllergyNotes(newNotes);
        }}
      />

      {selectedOrderForTicket && (
        <ThermalTicketModal
          isOpen={true}
          onClose={() => setSelectedOrderForTicket(null)}
          order={selectedOrderForTicket}
          branch={branch}
        />
      )}

    </div>
  );
};
