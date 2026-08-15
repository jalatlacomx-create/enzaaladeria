import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Check, 
  MapPin, 
  DollarSign, 
  CreditCard, 
  Smartphone, 
  Utensils, 
  ShoppingBag, 
  Bike, 
  Copy, 
  AlertCircle,
  Navigation,
  Percent,
  Receipt,
  ShieldAlert,
  Search,
  User,
  Phone,
  Sparkles
} from 'lucide-react';
import { 
  OrderItem, 
  Customer, 
  CustomerAddress, 
  Branch, 
  DeliveryType, 
  PaymentMethod,
  Order
} from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';
import { AllergiesModal } from './AllergiesModal';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: OrderItem[];
  branch: Branch;
  customers: Customer[];
  selectedCustomer: Customer | null;
  setSelectedCustomer: (c: Customer | null) => void;
  onOpenMapModal: () => void;
  deliveryAddress: CustomerAddress | null;
  deliveryFee: number;
  distanceKm: number;
  estimatedMinutes: number;
  initialAllergies?: string[];
  initialAllergyNotes?: string;
  onOrderCompleted: (newOrder: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  branch,
  customers,
  selectedCustomer,
  setSelectedCustomer,
  onOpenMapModal,
  deliveryAddress,
  deliveryFee,
  distanceKm,
  estimatedMinutes,
  initialAllergies = [],
  initialAllergyNotes = '',
  onOrderCompleted,
}) => {
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('para_llevar');
  const [tableNumber, setTableNumber] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [cashPaid, setCashPaid] = useState<string>('');
  const [copiedClabe, setCopiedClabe] = useState(false);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [orderNotes, setOrderNotes] = useState('');
  const [orderAllergies, setOrderAllergies] = useState<string[]>(initialAllergies);
  const [orderAllergyNotes, setOrderAllergyNotes] = useState<string>(initialAllergyNotes);
  const [isAllergiesModalOpen, setIsAllergiesModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quick Customer Search by Phone or Name
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);

  const matchedCustomers = useMemo(() => {
    if (!customerSearchQuery.trim()) return [];
    const q = customerSearchQuery.toLowerCase().replace(/\D/g, '');
    const textQ = customerSearchQuery.toLowerCase();
    return customers.filter((c) => {
      const cPhone = c.phone.replace(/\D/g, '');
      const matchPhone = q.length >= 3 && cPhone.includes(q);
      const matchName = c.name.toLowerCase().includes(textQ);
      return matchPhone || matchName;
    });
  }, [customerSearchQuery, customers]);

  // Sync initial allergies if updated from cart
  useEffect(() => {
    if (initialAllergies.length > 0) {
      setOrderAllergies(initialAllergies);
    }
  }, [initialAllergies]);

  // Combine order-level allergies with item-level allergies
  const allDetectedAllergies = useMemo(() => {
    const fromItems = cartItems.flatMap((it) => it.allergies || []);
    return [...orderAllergies, ...fromItems].filter((v, i, a) => a.indexOf(v) === i);
  }, [orderAllergies, cartItems]);

  // Subtotal calculation
  const subtotal = useMemo(() => {
    return cartItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
  }, [cartItems]);

  const activeDeliveryFee = deliveryType === 'domicilio' ? deliveryFee : 0;
  const grandTotal = Math.max(0, subtotal + activeDeliveryFee - discountAmount);

  // Cash change calculation
  const paidNumber = parseFloat(cashPaid) || 0;
  const cashChange = paidNumber >= grandTotal ? paidNumber - grandTotal : 0;

  // Sync default cash payment amount when grand total changes
  useEffect(() => {
    if (grandTotal > 0 && !cashPaid) {
      // Suggest closest standard denomination ($200, $500, etc.)
      const nextNom = grandTotal <= 100 ? 100 : grandTotal <= 200 ? 200 : grandTotal <= 500 ? 500 : 1000;
      setCashPaid(nextNom.toString());
    }
  }, [grandTotal]);

  if (!isOpen) return null;

  const handleCopyClabe = () => {
    navigator.clipboard.writeText('012 610 0154892301 84');
    setCopiedClabe(true);
    setTimeout(() => setCopiedClabe(false), 2500);
  };

  const handleConfirmOrder = async () => {
    if (!selectedCustomer) {
      setErrorMessage('Por favor selecciona o ingresa los datos del cliente.');
      return;
    }

    if (deliveryType === 'domicilio' && !deliveryAddress) {
      setErrorMessage('Para pedidos a domicilio es necesario confirmar la ubicación en el mapa.');
      return;
    }

    if (paymentMethod === 'efectivo' && paidNumber < grandTotal) {
      setErrorMessage(`El monto recibido en efectivo ($${paidNumber}) es menor al total ($${grandTotal}).`);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const orderPayload: Partial<Order> = {
        branchId: branch.id,
        customer: {
          id: selectedCustomer.id,
          name: selectedCustomer.name,
          phone: selectedCustomer.phone,
          address: deliveryType === 'domicilio' ? (deliveryAddress || undefined) : undefined,
        },
        deliveryType,
        tableNumber: deliveryType === 'comer_aqui' ? tableNumber : undefined,
        deliveryInfo: deliveryType === 'domicilio' && deliveryAddress ? {
          distanceKm,
          estimatedMinutes,
          deliveryFee: activeDeliveryFee,
          destinationCoords: deliveryAddress.coords,
        } : undefined,
        items: cartItems,
        subtotal,
        deliveryFee: activeDeliveryFee,
        discount: discountAmount,
        total: grandTotal,
        payment: {
          method: paymentMethod,
          paidAmount: paymentMethod === 'efectivo' ? paidNumber : grandTotal,
          change: paymentMethod === 'efectivo' ? cashChange : 0,
          status: paymentMethod === 'spei' ? 'pagado' : paymentMethod === 'tarjeta' ? 'pagado' : 'pendiente',
          speiReference: paymentMethod === 'spei' ? `ENZ-${Math.floor(100000 + Math.random() * 900000)}` : undefined,
        },
        allergies: allDetectedAllergies,
        allergyNotes: orderAllergyNotes,
        notes: orderNotes,
      };

      const created = await api.createOrder(orderPayload);
      soundManager.playNewOrderChime();
      onOrderCompleted(created);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al procesar el pedido. Intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="checkout-modal" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Finalizar y Transmitir Pedido</h3>
              <p className="text-xs text-slate-500">
                Sucursal {branch.name} • {cartItems.reduce((acc, it) => acc + it.quantity, 0)} productos
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: 2 Columns */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto">
          
          {/* Left Column: Delivery & Payment Options */}
          <div className="flex-1 p-5 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-200">
            
            {/* 1. Delivery Type Selection */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                1. Modalidad de Entrega
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  id="deltype-eatin"
                  type="button"
                  onClick={() => setDeliveryType('comer_aqui')}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    deliveryType === 'comer_aqui'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Utensils className="w-5 h-5" />
                  <span className="text-xs font-bold">Comer Aquí</span>
                </button>

                <button
                  id="deltype-takeaway"
                  type="button"
                  onClick={() => setDeliveryType('para_llevar')}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    deliveryType === 'para_llevar'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span className="text-xs font-bold">Para Llevar</span>
                </button>

                <button
                  id="deltype-delivery"
                  type="button"
                  onClick={() => setDeliveryType('domicilio')}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    deliveryType === 'domicilio'
                      ? 'bg-orange-50 border-orange-500 text-orange-700 ring-1 ring-orange-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Bike className="w-5 h-5" />
                  <span className="text-xs font-bold">A Domicilio</span>
                </button>
              </div>

              {/* Table selector for Comer Aquí */}
              {deliveryType === 'comer_aqui' && (
                <div className="mt-3 bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Número de Mesa:</span>
                  <div className="flex items-center gap-1.5">
                    {['1', '2', '3', '4', '5', '6', 'Barra'].map((tbl) => (
                      <button
                        key={tbl}
                        onClick={() => setTableNumber(tbl)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                          tableNumber === tbl
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        {tbl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery Address & Map Launcher */}
              {deliveryType === 'domicilio' && (
                <div className="mt-3 bg-orange-50/50 p-3.5 rounded-xl border border-orange-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-800 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      Ubicación de Envío en Oaxaca
                    </span>
                    <button
                      id="open-map-from-checkout-btn"
                      onClick={onOpenMapModal}
                      className="text-xs bg-orange-500 hover:bg-orange-600 text-white font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{deliveryAddress ? 'Cambiar Pin en Mapa' : 'Fijar en Mapa Leaflet'}</span>
                    </button>
                  </div>

                  {deliveryAddress ? (
                    <div className="text-xs text-slate-700 space-y-1 bg-white p-2.5 rounded-lg border border-orange-200">
                      <div className="font-semibold text-slate-900">{deliveryAddress.street}</div>
                      <div className="text-slate-500">{deliveryAddress.neighborhood}</div>
                      {deliveryAddress.references && (
                        <div className="text-[11px] text-slate-500 italic">Ref: {deliveryAddress.references}</div>
                      )}
                      <div className="flex items-center gap-3 pt-1 text-[11px] text-orange-700 font-mono font-bold">
                        <span>Distancia: {distanceKm} km</span>
                        <span>•</span>
                        <span>Tiempo: ~{estimatedMinutes} min</span>
                        <span>•</span>
                        <span>Tarifa: ${deliveryFee} MXN</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>Haz clic en "Fijar en Mapa Leaflet" para calcular la ruta exacta y tarifa de envío.</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 2. Payment Method Selection */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                2. Método de Pago
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  id="pay-cash"
                  type="button"
                  onClick={() => setPaymentMethod('efectivo')}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === 'efectivo'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <DollarSign className="w-5 h-5" />
                  <span className="text-xs font-bold">Efectivo</span>
                </button>

                <button
                  id="pay-spei"
                  type="button"
                  onClick={() => setPaymentMethod('spei')}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === 'spei'
                      ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Smartphone className="w-5 h-5" />
                  <span className="text-xs font-bold">SPEI / Transf.</span>
                </button>

                <button
                  id="pay-card"
                  type="button"
                  onClick={() => setPaymentMethod('tarjeta')}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === 'tarjeta'
                      ? 'bg-purple-50 border-purple-500 text-purple-700 ring-1 ring-purple-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span className="text-xs font-bold">Tarjeta / Clip</span>
                </button>
              </div>

              {/* Cash Calculator */}
              {paymentMethod === 'efectivo' && (
                <div className="mt-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Paga con Efectivo ($):</span>
                    <div className="flex gap-1">
                      {[grandTotal, 100, 200, 500, 1000].filter((val, i, arr) => arr.indexOf(val) === i && val >= grandTotal).slice(0, 4).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setCashPaid(val.toString())}
                          className="px-2 py-0.5 rounded bg-white hover:bg-slate-100 text-[11px] font-mono text-emerald-700 border border-slate-200"
                        >
                          ${val}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      id="cash-paid-input"
                      type="number"
                      value={cashPaid}
                      onChange={(e) => setCashPaid(e.target.value)}
                      placeholder="Monto entregado"
                      className="flex-1 bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-sm font-mono text-slate-800 focus:outline-none"
                    />
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Cambio a Regresar:</div>
                      <div className="text-base font-black text-emerald-700 font-mono">
                        ${cashChange.toFixed(2)} MXN
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SPEI Details */}
              {paymentMethod === 'spei' && (
                <div className="mt-3 bg-blue-50 p-3.5 rounded-xl border border-blue-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-blue-900 font-semibold">
                    <span>Banco: BBVA Bancomer Oaxaca</span>
                    <span className="text-[11px] text-blue-600">EnZaaladeria S.A.</span>
                  </div>
                  <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-blue-200">
                    <span className="font-mono text-xs text-slate-800">CLABE: 012 610 0154892301 84</span>
                    <button
                      onClick={handleCopyClabe}
                      className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedClabe ? '¡Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Menciona tu nombre o folio al transferir. El KDS se actualizará automáticamente.
                  </p>
                </div>
              )}
            </div>

            {/* 3. Allergies & Inocuidad Section */}
            <div className="space-y-1.5 p-3 rounded-xl border border-rose-200 bg-rose-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-black uppercase text-rose-800">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>Alergias & Restricciones Alimentarias</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAllergiesModalOpen(true)}
                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  {allDetectedAllergies.length > 0 ? 'Editar Alergias' : '+ Agregar Alergias'}
                </button>
              </div>

              {allDetectedAllergies.length > 0 ? (
                <div className="pt-1.5 space-y-1">
                  <div className="flex flex-wrap gap-1">
                    {allDetectedAllergies.map((alg) => (
                      <span
                        key={alg}
                        className="bg-rose-200/90 text-rose-950 font-bold px-2 py-0.5 rounded text-[11px] border border-rose-300"
                      >
                        ⚠️ {alg}
                      </span>
                    ))}
                  </div>
                  {orderAllergyNotes && (
                    <div className="text-[10px] text-rose-800 italic">
                      Nota: {orderAllergyNotes}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-rose-600/80">
                  Sin restricciones declaradas. Haz clic para alertar a cocina sobre nueces, lácteos, gluten, etc.
                </p>
              )}
            </div>

            {/* 4. General Order Notes */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
                4. Notas Generales del Pedido
              </label>
              <input
                id="order-notes-input"
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Ej. Factura requerida, no incluir cubiertos plásticos..."
                className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-lg px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
              />
            </div>

          </div>

          {/* Right Column: Customer info & Order breakdown */}
          <div className="w-full lg:w-80 bg-slate-50 p-5 flex flex-col justify-between space-y-4">
            
            <div className="space-y-4">
              
              {/* Customer Box */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Cliente del Pedido
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSearchingCustomer(!isSearchingCustomer)}
                    className="text-[11px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Search className="w-3 h-3" />
                    <span>{isSearchingCustomer ? 'Cerrar' : 'Buscar por Tel.'}</span>
                  </button>
                </div>

                {isSearchingCustomer && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-100 animate-fade-in">
                    <div className="relative">
                      <Phone className="w-3 h-3 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        placeholder="Buscar por teléfono o nombre..."
                        value={customerSearchQuery}
                        onChange={(e) => setCustomerSearchQuery(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-7 pr-2 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        autoFocus
                      />
                    </div>

                    {matchedCustomers.length > 0 ? (
                      <div className="max-h-32 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white shadow-xs">
                        {matchedCustomers.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedCustomer(c);
                              setIsSearchingCustomer(false);
                              setCustomerSearchQuery('');
                              soundManager.playSuccessTone();
                            }}
                            className="w-full p-2 text-left hover:bg-emerald-50 flex items-center justify-between text-xs transition-colors cursor-pointer"
                          >
                            <div>
                              <div className="font-bold text-slate-900">{c.name}</div>
                              <div className="text-[10px] text-emerald-700 font-mono">📞 {c.phone}</div>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                              Elegir
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : customerSearchQuery ? (
                      <p className="text-[11px] text-slate-400 text-center py-1">No se encontró cliente con ese teléfono</p>
                    ) : null}
                  </div>
                )}

                {selectedCustomer ? (
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                        <User className="w-3 h-3 text-emerald-600" />
                        <span>{selectedCustomer.name}</span>
                      </div>
                      <div className="text-[11px] text-emerald-700 font-mono font-semibold">
                        📞 {selectedCustomer.phone}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Historial: {selectedCustomer.totalOrders || 0} pedidos
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(null)}
                      className="text-[10px] text-slate-400 hover:text-rose-600 underline cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 italic flex items-center justify-between pt-1">
                    <span>Cliente de Mostrador (Sin registrar)</span>
                  </div>
                )}
              </div>

              {/* Items Summary list */}
              <div className="space-y-2 max-h-44 overflow-y-auto">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Resumen de Productos ({cartItems.length})
                </span>
                {cartItems.map((it, idx) => (
                  <div key={idx} className="flex justify-between items-start text-xs border-b border-slate-200 pb-1.5">
                    <div>
                      <span className="font-bold text-slate-800">{it.quantity}x {it.name}</span>
                      {it.details && (
                        <p className="text-[10px] text-slate-500 line-clamp-1">{it.details}</p>
                      )}
                    </div>
                    <span className="font-mono text-slate-700 shrink-0 font-bold ml-2">
                      ${it.price * it.quantity}
                    </span>
                  </div>
                ))}
              </div>

              {/* Total Calculation breakdown */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs shadow-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span className="font-mono text-slate-800">${subtotal}</span>
                </div>
                {deliveryType === 'domicilio' && (
                  <div className="flex justify-between text-orange-700 font-semibold">
                    <span>Envío ({distanceKm} km):</span>
                    <span className="font-mono">+${deliveryFee}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-rose-700 font-semibold">
                    <span>Descuento:</span>
                    <span className="font-mono">-${discountAmount}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline font-bold">
                  <span className="text-sm text-slate-800">TOTAL A PAGAR:</span>
                  <span className="text-xl font-black text-emerald-700 font-mono">
                    ${grandTotal} MXN
                  </span>
                </div>
              </div>

              {errorMessage && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-2.5 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <button
                id="submit-order-btn"
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmOrder}
                className="w-full py-3 rounded-lg text-xs font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>{isSubmitting ? 'Transmitiendo...' : `Confirmar y Enviar a Cocina ($${grandTotal})`}</span>
              </button>
            </div>

          </div>

        </div>

      </div>

      <AllergiesModal
        isOpen={isAllergiesModalOpen}
        onClose={() => setIsAllergiesModalOpen(false)}
        selectedAllergies={orderAllergies}
        allergyNotes={orderAllergyNotes}
        onSave={(newAllergies, newNotes) => {
          setOrderAllergies(newAllergies);
          setOrderAllergyNotes(newNotes);
        }}
      />
    </div>
  );
};
