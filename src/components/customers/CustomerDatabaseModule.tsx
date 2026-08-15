import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  UserPlus, 
  Phone, 
  Mail, 
  MapPin, 
  ShoppingBag, 
  DollarSign, 
  Plus, 
  Edit3, 
  Trash2, 
  ArrowRight, 
  ExternalLink, 
  Sparkles, 
  Check, 
  Navigation,
  MessageSquare
} from 'lucide-react';
import { Branch, Customer, CustomerAddress, ActiveModule } from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';

interface CustomerDatabaseModuleProps {
  branch: Branch;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  onSelectCustomerForOrder: (customer: Customer) => void;
  onNavigateToModule: (module: ActiveModule) => void;
}

export const CustomerDatabaseModule: React.FC<CustomerDatabaseModuleProps> = ({
  branch,
  customers,
  setCustomers,
  onSelectCustomerForOrder,
  onNavigateToModule,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    customers[0]?.id || null
  );

  // Edit / Add address modal
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Filter customers
  const filteredCustomers = useMemo(() => {
    if (!searchTerm.trim()) return customers;
    const q = searchTerm.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.firstName && c.firstName.toLowerCase().includes(q)) ||
        (c.lastNamePaternal && c.lastNamePaternal.toLowerCase().includes(q)) ||
        (c.lastNameMaternal && c.lastNameMaternal.toLowerCase().includes(q)) ||
        c.phone.includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.addresses && c.addresses.some((a) => a.neighborhood.toLowerCase().includes(q) || a.street.toLowerCase().includes(q)))
    );
  }, [customers, searchTerm]);

  // Selected customer object
  const activeCustomer = useMemo(() => {
    return customers.find((c) => c.id === selectedCustomerId) || customers[0] || null;
  }, [customers, selectedCustomerId]);

  // Total metrics
  const totalClients = customers.length;
  const totalOrdersAll = customers.reduce((acc, c) => acc + (c.totalOrders || 0), 0);
  const totalRevenueAll = customers.reduce((acc, c) => acc + (c.totalSpent || c.totalOrders * 165), 0);

  // Action: Select and start order
  const handleStartOrderForCustomer = (c: Customer) => {
    onSelectCustomerForOrder(c);
    soundManager.playSuccessTone();
    onNavigateToModule('pedido_captura');
  };

  // Action: Edit in Pág 1
  const handleEditInRegistrationPage = (c: Customer) => {
    onSelectCustomerForOrder(c);
    soundManager.playStatusTone();
    onNavigateToModule('cliente_registro');
  };

  return (
    <div id="base-clientes-module" className="flex flex-col h-full space-y-3 overflow-y-auto">
      
      {/* Header with Title & Stats */}
      <div className="bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-base">
            8
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-tight">
              Pág 8: Base de Datos Centralizada de Usuarios
            </h2>
            <p className="text-xs text-slate-500">
              Directorio de clientes de Zaachila y Xoxo, historial de consumo y gestión de direcciones
            </p>
          </div>
        </div>

        {/* Action: New Customer Button */}
        <button
          id="btn-register-new-customer"
          onClick={() => {
            onNavigateToModule('cliente_registro');
            soundManager.playStatusTone();
          }}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow transition-all whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Registrar Nuevo Cliente (Pág 1)</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Clientes Registrados
          </span>
          <span className="text-xl font-black text-slate-900 font-mono mt-0.5 block">
            {totalClients}
          </span>
        </div>

        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Comandas Totales Acumuladas
          </span>
          <span className="text-xl font-black text-emerald-700 font-mono mt-0.5 block">
            {totalOrdersAll}
          </span>
        </div>

        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Consumo Total Histórico
          </span>
          <span className="text-xl font-black text-emerald-800 font-mono mt-0.5 block">
            ${totalRevenueAll.toLocaleString('es-MX')} MXN
          </span>
        </div>
      </div>

      {/* 2-Column Split: Customer List (55%) & Customer Detail Profile (45%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        
        {/* Left Column: Customer Directory List */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col min-h-0 overflow-hidden">
          
          {/* Search Bar */}
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                id="search-user-db-input"
                type="text"
                placeholder="Buscar por nombre, apellido, teléfono, colonia o referencia..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
              />
            </div>
          </div>

          {/* Customer Items List */}
          <div className="overflow-y-auto divide-y divide-slate-100 flex-1 max-h-[calc(100vh-270px)]">
            {filteredCustomers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No se encontraron clientes con el criterio "{searchTerm}"
              </div>
            ) : (
              filteredCustomers.map((c) => {
                const isSelected = activeCustomer?.id === c.id;
                const primaryAddr = c.addresses?.[0];

                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setSelectedCustomerId(c.id);
                      soundManager.playStatusTone();
                    }}
                    className={`p-3 cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                      isSelected ? 'bg-emerald-50/80 border-l-4 border-emerald-700' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                        isSelected ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {c.name.charAt(0)}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900 text-xs truncate">{c.name}</p>
                          {c.totalOrders > 5 && (
                            <span className="bg-amber-100 text-amber-900 text-[9px] px-1.5 py-0.2 rounded font-bold">
                              VIP
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{c.phone}</span>
                          {primaryAddr && (
                            <span className="text-slate-400 truncate">
                              • {primaryAddr.neighborhood}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-right hidden sm:block font-mono text-[11px]">
                        <span className="font-bold text-slate-800">{c.totalOrders} pedidos</span>
                        <p className="text-slate-400 text-[10px]">
                          ${c.totalSpent ? c.totalSpent.toLocaleString('es-MX') : (c.totalOrders * 165).toLocaleString('es-MX')}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartOrderForCustomer(c);
                        }}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors flex items-center gap-1"
                        title="Crear pedido para este cliente"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Pedido</span>
                      </button>
                    </div>

                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Right Column: Detailed Customer Profile & Address Management */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between space-y-4 overflow-y-auto max-h-[calc(100vh-270px)]">
          {activeCustomer ? (
            <div className="space-y-4">
              
              {/* Profile Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-bold text-lg shadow-md">
                    {activeCustomer.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-sm leading-tight">
                      {activeCustomer.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      Tel: {activeCustomer.phone}
                    </p>
                    {activeCustomer.email && (
                      <p className="text-xs text-slate-500">{activeCustomer.email}</p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleEditInRegistrationPage(activeCustomer)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                  title="Editar en Pág 1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
              </div>

              {/* Preferences / Notes */}
              {activeCustomer.notes && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 flex items-start gap-2">
                  <span className="font-bold">📝 Notas:</span>
                  <span>{activeCustomer.notes}</span>
                </div>
              )}

              {/* Historic Stats */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    Pedidos Realizados
                  </span>
                  <span className="text-lg font-black text-slate-900 font-mono">
                    {activeCustomer.totalOrders} comandas
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    Gasto Total Acumulado
                  </span>
                  <span className="text-lg font-black text-emerald-800 font-mono">
                    ${activeCustomer.totalSpent ? activeCustomer.totalSpent.toLocaleString('es-MX') : (activeCustomer.totalOrders * 165).toLocaleString('es-MX')} MXN
                  </span>
                </div>
              </div>

              {/* Registered Addresses (Primary + Alternates) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1 text-emerald-800">
                    <MapPin className="w-3.5 h-3.5" />
                    Direcciones Registradas ({activeCustomer.addresses?.length || 0})
                  </h4>
                  <button
                    onClick={() => handleEditInRegistrationPage(activeCustomer)}
                    className="text-[11px] text-emerald-700 hover:underline font-bold"
                  >
                    + Añadir Dirección
                  </button>
                </div>

                <div className="space-y-2">
                  {(!activeCustomer.addresses || activeCustomer.addresses.length === 0) ? (
                    <p className="text-xs text-slate-400 italic">No tiene direcciones registradas</p>
                  ) : (
                    activeCustomer.addresses.map((addr, idx) => (
                      <div
                        key={addr.id || idx}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span className="flex items-center gap-1.5 text-emerald-900">
                            📍 {addr.label || (idx === 0 ? 'Casa (Principal)' : `Alterna #${idx}`)}
                          </span>
                          {idx === 0 && (
                            <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.2 rounded font-bold">
                              Predeterminada
                            </span>
                          )}
                        </div>
                        <p className="text-slate-800 font-medium">{addr.street}, {addr.neighborhood}</p>
                        {addr.references && (
                          <p className="text-slate-500 text-[11px]">Ref: {addr.references}</p>
                        )}
                        {addr.coords && (
                          <p className="text-[10px] text-slate-400 font-mono">
                            Coords: [{addr.coords[0].toFixed(4)}, {addr.coords[1].toFixed(4)}]
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* WhatsApp Contact Action */}
              <div className="pt-2">
                <a
                  href={`https://wa.me/52${activeCustomer.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-700" />
                  <span>Contactar por WhatsApp (+52 {activeCustomer.phone})</span>
                </a>
              </div>

              {/* Main Action: Create Order for this user */}
              <button
                id="btn-create-order-active-customer"
                onClick={() => handleStartOrderForCustomer(activeCustomer)}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Capturar Pedido para {activeCustomer.name} (Pág 2)</span>
                <ArrowRight className="w-4 h-4" />
              </button>

            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400 flex flex-col items-center justify-center h-full">
              <Users className="w-8 h-8 text-slate-300 mb-2" />
              <p>Selecciona un cliente de la lista para ver su ficha</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
