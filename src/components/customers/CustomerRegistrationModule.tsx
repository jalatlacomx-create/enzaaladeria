import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Plus, 
  Trash2, 
  Check, 
  ArrowRight, 
  Search, 
  Compass, 
  Navigation, 
  Home, 
  Briefcase, 
  Dumbbell, 
  FileText, 
  Sparkles, 
  Layers, 
  Users,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import L from 'leaflet';
import { Branch, Customer, CustomerAddress, ActiveModule } from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';

interface CustomerRegistrationModuleProps {
  branch: Branch;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  selectedCustomer: Customer | null;
  onSelectCustomer: (customer: Customer) => void;
  onNavigateToModule: (module: ActiveModule) => void;
}

// Preset locations for quick navigation in Oaxaca
const PRESET_LOCATIONS = [
  { name: 'Zaachila Centro', coords: [16.9540, -96.7490] as [number, number], desc: 'Plaza Principal & Mercado' },
  { name: 'San Sebastián, Zaachila', coords: [16.9580, -96.7440] as [number, number], desc: 'Zona Norte' },
  { name: 'Xoxocotlán Centro', coords: [17.0260, -96.7320] as [number, number], desc: 'Parque Central' },
  { name: 'Fracc. Indeco Xoxo', coords: [17.0310, -96.7350] as [number, number], desc: 'Calzada de los Deportes' },
  { name: 'Cuilápam de Guerrero', coords: [16.9930, -96.7780] as [number, number], desc: 'Ex Convento' },
  { name: 'San Raymundo Jalpan', coords: [16.9720, -96.7620] as [number, number], desc: 'Congreso del Estado' },
  { name: 'Oaxaca Centro', coords: [17.0600, -96.7250] as [number, number], desc: 'Zócalo / Llano' },
];

export const CustomerRegistrationModule: React.FC<CustomerRegistrationModuleProps> = ({
  branch,
  customers,
  setCustomers,
  selectedCustomer,
  onSelectCustomer,
  onNavigateToModule,
}) => {
  // Form State
  const [firstName, setFirstName] = useState('');
  const [lastNamePaternal, setLastNamePaternal] = useState('');
  const [lastNameMaternal, setLastNameMaternal] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  // Primary Address
  const [primaryStreet, setPrimaryStreet] = useState('');
  const [primaryNeighborhood, setPrimaryNeighborhood] = useState('');
  const [primaryReferences, setPrimaryReferences] = useState('');
  const [primaryLabel, setPrimaryLabel] = useState('Casa');

  // Alternate Addresses
  const [alternateAddresses, setAlternateAddresses] = useState<
    Array<{ id: string; label: string; street: string; neighborhood: string; references: string; coords: [number, number] }>
  >([]);

  // Map Coordinates & State
  const [selectedCoords, setSelectedCoords] = useState<[number, number]>(branch.coords);
  const [mapLayer, setMapLayer] = useState<'streets' | 'satellite'>('streets');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Search existing customer
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Customer[]>([]);

  // Phone Autofill State & Notice
  const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);
  const [isAutoFilled, setIsAutoFilled] = useState(false);
  const lastAutoFilledPhoneRef = useRef<string>('');

  // Map DOM reference
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Calculate distance to branch
  const distanceKm = React.useMemo(() => {
    const lat1 = branch.coords[0];
    const lon1 = branch.coords[1];
    const lat2 = selectedCoords[0];
    const lon2 = selectedCoords[1];
    const R = 6371; // km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.max(0.4, Number((R * c).toFixed(1)));
  }, [branch.coords, selectedCoords]);

  const estimatedDeliveryFee = React.useMemo(() => {
    return Math.round(branch.deliveryBaseFee + Math.max(0, distanceKm - 2) * branch.deliveryPerKm);
  }, [branch, distanceKm]);

  // Leaflet Map Initialization
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: branch.coords,
        zoom: 14,
        zoomControl: true,
      });

      // Default OpenStreetMap layer
      const streetsLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      tileLayerRef.current = streetsLayer;

      // Custom Branch Marker
      const branchIcon = L.divIcon({
        className: 'custom-branch-marker',
        html: `
          <div style="background-color: #047857; color: white; border: 2px solid white; border-radius: 9999px; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3);">
            🥗
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      L.marker(branch.coords, { icon: branchIcon })
        .addTo(map)
        .bindPopup(`<b>${branch.name}</b><br>${branch.address}`)
        .openPopup();

      // Custom Draggable Destination Marker
      const destIcon = L.divIcon({
        className: 'custom-dest-marker',
        html: `
          <div style="background-color: #f97316; color: white; border: 2px solid white; border-radius: 9999px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; font-size: 14px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); animation: pulse 2s infinite;">
            📍
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker(branch.coords, {
        draggable: true,
        icon: destIcon,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setSelectedCoords([pos.lat, pos.lng]);
        soundManager.playStatusTone();
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        setSelectedCoords([e.latlng.lat, e.latlng.lng]);
        soundManager.playStatusTone();
      });

      markerRef.current = marker;
      mapInstanceRef.current = map;
    }

    return () => {
      // Map instance preserved or cleaned up if unmounted
    };
  }, [branch]);

  // Handle Layer Toggle (Streets vs Satellite)
  const handleToggleMapLayer = (layer: 'streets' | 'satellite') => {
    setMapLayer(layer);
    if (!mapInstanceRef.current || !tileLayerRef.current) return;

    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    if (layer === 'satellite') {
      const satLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
          maxZoom: 18,
        }
      ).addTo(mapInstanceRef.current);
      tileLayerRef.current = satLayer;
    } else {
      const streetsLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);
      tileLayerRef.current = streetsLayer;
    }
  };

  // Fly to preset location
  const handleFlyToPreset = (coords: [number, number]) => {
    setSelectedCoords(coords);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(coords, 15, { duration: 1.2 });
    }
    if (markerRef.current) {
      markerRef.current.setLatLng(coords);
    }
    soundManager.playStatusTone();
  };

  // Filter customers for search
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }
    const q = searchTerm.toLowerCase();
    const matches = customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.firstName && c.firstName.toLowerCase().includes(q)) ||
        (c.lastNamePaternal && c.lastNamePaternal.toLowerCase().includes(q)) ||
        c.phone.includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
    setSearchResults(matches.slice(0, 5));
  }, [searchTerm, customers]);

  // Clean phone digits for matching
  const phoneDigits = React.useMemo(() => phone.replace(/\D/g, ''), [phone]);

  // Find customers matching the typed phone
  const matchingPhoneCustomers = React.useMemo(() => {
    if (phoneDigits.length < 4) return [];
    return customers.filter((c) => {
      const cDigits = c.phone.replace(/\D/g, '');
      return cDigits.includes(phoneDigits) || phoneDigits.includes(cDigits);
    });
  }, [phoneDigits, customers]);

  // Exact match on 10 digits
  const exactPhoneCustomer = React.useMemo(() => {
    if (phoneDigits.length < 7) return null;
    return customers.find((c) => c.phone.replace(/\D/g, '') === phoneDigits) || null;
  }, [phoneDigits, customers]);

  // Load customer into form with full auto-fill
  const handleAutoFillCustomer = (c: Customer, source = 'manual') => {
    onSelectCustomer(c);
    setFirstName(c.firstName || c.name.split(' ')[0] || '');
    setLastNamePaternal(c.lastNamePaternal || c.name.split(' ')[1] || '');
    setLastNameMaternal(c.lastNameMaternal || c.name.split(' ')[2] || '');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setNotes(c.notes || '');

    if (c.addresses && c.addresses.length > 0) {
      const primary = c.addresses[0];
      setPrimaryStreet(primary.street);
      setPrimaryNeighborhood(primary.neighborhood);
      setPrimaryReferences(primary.references);
      setPrimaryLabel(primary.label || 'Casa');
      setSelectedCoords(primary.coords || branch.coords);

      if (mapInstanceRef.current && primary.coords) {
        mapInstanceRef.current.flyTo(primary.coords, 15);
      }
      if (markerRef.current && primary.coords) {
        markerRef.current.setLatLng(primary.coords);
      }

      if (c.addresses.length > 1) {
        setAlternateAddresses(c.addresses.slice(1));
      } else {
        setAlternateAddresses([]);
      }
    }

    setSearchTerm('');
    setSearchResults([]);
    setIsAutoFilled(true);
    setAutoFillNotice(`⚡ ¡Datos de "${c.name}" autorellenados desde la Base de Datos!`);
    soundManager.playSuccessTone();

    // Auto-dismiss banner after 5 seconds
    setTimeout(() => {
      setAutoFillNotice(null);
    }, 5000);
  };

  const handleSelectExistingCustomer = (c: Customer) => {
    handleAutoFillCustomer(c, 'búsqueda');
  };

  // Trigger auto-fill when full phone (10 digits) is typed and matches a known customer
  useEffect(() => {
    if (
      exactPhoneCustomer &&
      exactPhoneCustomer.id !== selectedCustomer?.id &&
      lastAutoFilledPhoneRef.current !== phoneDigits
    ) {
      lastAutoFilledPhoneRef.current = phoneDigits;
      handleAutoFillCustomer(exactPhoneCustomer, 'teléfono');
    }
  }, [exactPhoneCustomer, selectedCustomer, phoneDigits]);

  // Add Alternate Address row
  const handleAddAlternateAddress = () => {
    const newAddr = {
      id: `addr-alt-${Date.now()}`,
      label: 'Oficina',
      street: '',
      neighborhood: '',
      references: '',
      coords: selectedCoords,
    };
    setAlternateAddresses([...alternateAddresses, newAddr]);
    soundManager.playStatusTone();
  };

  const handleRemoveAlternateAddress = (id: string) => {
    setAlternateAddresses(alternateAddresses.filter((a) => a.id !== id));
  };

  const handleUpdateAlternateAddress = (id: string, field: string, value: any) => {
    setAlternateAddresses(
      alternateAddresses.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    );
  };

  // Submit and Navigate
  const handleSaveAndContinue = async (goToOrder = true) => {
    if (!firstName.trim()) {
      alert('Por favor ingrese al menos el nombre del cliente');
      return;
    }
    if (!phone.trim()) {
      alert('Por favor ingrese el número telefónico de contacto');
      return;
    }

    setIsSaving(true);
    try {
      const fullName = [firstName.trim(), lastNamePaternal.trim(), lastNameMaternal.trim()]
        .filter(Boolean)
        .join(' ');

      const primaryAddressObj: CustomerAddress = {
        id: `addr-pri-${Date.now()}`,
        label: primaryLabel,
        street: primaryStreet.trim() || 'Dirección de Entrega',
        neighborhood: primaryNeighborhood.trim() || 'Zaachila/Xoxo',
        references: primaryReferences.trim(),
        coords: selectedCoords,
        isDefault: true,
      };

      const allAddresses: CustomerAddress[] = [
        primaryAddressObj,
        ...alternateAddresses.map((a) => ({
          ...a,
          coords: a.coords || selectedCoords,
        })),
      ];

      // Check if existing
      let savedCustomer: Customer;
      if (selectedCustomer && selectedCustomer.id) {
        savedCustomer = await api.updateCustomer(selectedCustomer.id, {
          name: fullName,
          firstName: firstName.trim(),
          lastNamePaternal: lastNamePaternal.trim(),
          lastNameMaternal: lastNameMaternal.trim(),
          phone: phone.trim(),
          email: email.trim(),
          notes: notes.trim(),
          addresses: allAddresses,
        });
        setCustomers((prev) => prev.map((c) => (c.id === savedCustomer.id ? savedCustomer : c)));
      } else {
        savedCustomer = await api.createCustomer({
          name: fullName,
          firstName: firstName.trim(),
          lastNamePaternal: lastNamePaternal.trim(),
          lastNameMaternal: lastNameMaternal.trim(),
          phone: phone.trim(),
          email: email.trim(),
          notes: notes.trim(),
          addresses: allAddresses,
        });
        setCustomers((prev) => [savedCustomer, ...prev]);
      }

      onSelectCustomer(savedCustomer);
      setSaveSuccess(true);
      soundManager.playSuccessTone();

      setTimeout(() => {
        if (goToOrder) {
          onNavigateToModule('pedido_captura');
        }
      }, 400);
    } catch (err) {
      console.error('Error saving customer:', err);
      alert('Hubo un error al registrar el cliente. Por favor intente de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="cliente-registro-module" className="flex flex-col h-full space-y-3 overflow-y-auto">
      
      {/* Header Bar: Title + Quick Search + Tab 8 Link */}
      <div className="bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
              1
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">
                Pág 1: Registro & Ubicación de Usuario
              </h2>
              <p className="text-xs text-slate-500">
                Alta de nuevo cliente con geolocalización satelital para entregas en Zaachila y Xoxocotlán
              </p>
            </div>
          </div>
        </div>

        {/* Search Existing Customer & Link to Tab 8 */}
        <div className="flex items-center gap-2 w-full md:w-auto relative">
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              id="search-client-input"
              type="text"
              placeholder="Buscar cliente existente (nombre/teléfono)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
            />

            {/* Autocomplete Dropdown */}
            {searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-50 overflow-hidden divide-y divide-slate-100">
                {searchResults.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => handleSelectExistingCustomer(c)}
                    className="p-2.5 hover:bg-emerald-50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{c.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {c.phone}
                        {c.addresses?.[0] && ` • ${c.addresses[0].neighborhood}`}
                      </p>
                    </div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-semibold">
                      Seleccionar
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            id="go-to-tab8-btn"
            onClick={() => onNavigateToModule('base_clientes')}
            title="Ir a Base de Datos General (Pág 8)"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">Pestaña 8 (BD Clientes)</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid: Form on Left (50%), Interactive Leaflet Map on Right (50%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        
        {/* Left Column (Customer & Addresses Form) */}
        <div className="lg:col-span-6 bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col space-y-4 overflow-y-auto max-h-[calc(100vh-170px)]">
          
          {/* Real-time Autofill Notification Toast */}
          {autoFillNotice && (
            <div className="bg-emerald-600 text-white rounded-lg p-2.5 flex items-center justify-between text-xs shadow-md animate-fade-in">
              <div className="flex items-center gap-2 font-semibold">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{autoFillNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setAutoFillNotice(null)}
                className="text-white/80 hover:text-white text-xs px-1.5 py-0.5 rounded hover:bg-white/10"
              >
                ✕
              </button>
            </div>
          )}

          {/* Active Client Banner if loaded */}
          {selectedCustomer && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[10px]">
                  ✓
                </div>
                <div>
                  <span className="font-bold text-emerald-900">Cliente Cargado de BD: </span>
                  <span className="text-emerald-800 font-medium">{selectedCustomer.name}</span>
                  {selectedCustomer.phone && (
                    <span className="text-emerald-700 font-mono text-[11px] ml-1.5">
                      ({selectedCustomer.phone})
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectCustomer(null as any);
                  setFirstName('');
                  setLastNamePaternal('');
                  setLastNameMaternal('');
                  setPhone('');
                  setEmail('');
                  setNotes('');
                  setPrimaryStreet('');
                  setPrimaryNeighborhood('');
                  setPrimaryReferences('');
                  setAlternateAddresses([]);
                  setIsAutoFilled(false);
                  setAutoFillNotice(null);
                  lastAutoFilledPhoneRef.current = '';
                }}
                className="text-slate-400 hover:text-slate-700 text-[11px] underline cursor-pointer"
              >
                Nuevo / Limpiar
              </button>
            </div>
          )}

          {/* Section 1: Customer Personal Details */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5 text-emerald-800">
              <User className="w-3.5 h-3.5" />
              1. Datos Personales del Cliente
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nombre(s) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="client-first-name"
                  type="text"
                  placeholder="Ej. Mariana"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Apellido Paterno
                </label>
                <input
                  id="client-last-paternal"
                  type="text"
                  placeholder="Ej. Morales"
                  value={lastNamePaternal}
                  onChange={(e) => setLastNamePaternal(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Apellido Materno
                </label>
                <input
                  id="client-last-maternal"
                  type="text"
                  placeholder="Ej. Vásquez"
                  value={lastNameMaternal}
                  onChange={(e) => setLastNameMaternal(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2.5">
              <div className="relative">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    Teléfono Móvil (WhatsApp) <span className="text-rose-500">*</span>
                  </label>
                  {exactPhoneCustomer ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-emerald-300 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping"></span>
                      ✓ En BD
                    </span>
                  ) : phoneDigits.length >= 7 ? (
                    <span className="bg-amber-50 text-amber-700 text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-200">
                      Nuevo en BD
                    </span>
                  ) : null}
                </div>

                <div className="relative">
                  <input
                    id="client-phone-input"
                    type="tel"
                    placeholder="Ej. 951 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && exactPhoneCustomer) {
                        e.preventDefault();
                        handleAutoFillCustomer(exactPhoneCustomer, 'enter');
                      }
                    }}
                    className={`w-full border rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none transition-all ${
                      exactPhoneCustomer
                        ? 'bg-emerald-50/60 border-emerald-400 text-emerald-950'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                  {exactPhoneCustomer && (
                    <button
                      type="button"
                      onClick={() => handleAutoFillCustomer(exactPhoneCustomer, 'icono')}
                      title="Autorellenar datos de este cliente"
                      className="absolute right-2 top-1.5 text-emerald-700 hover:text-emerald-900 bg-emerald-100 hover:bg-emerald-200 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      <span>Rellenar</span>
                    </button>
                  )}
                </div>

                {/* Real-time Autofill Suggestion Card */}
                {matchingPhoneCustomers.length > 0 && selectedCustomer?.id !== matchingPhoneCustomers[0].id && (
                  <div className="mt-2 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300 rounded-lg p-2.5 shadow-sm space-y-2 animate-fade-in z-20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>Cliente encontrado por teléfono:</span>
                      </div>
                      <span className="text-[10px] text-emerald-700 bg-white/80 px-1.5 py-0.2 rounded font-semibold">
                        Coincidencia exacta
                      </span>
                    </div>

                    <div className="divide-y divide-emerald-100 bg-white/90 rounded-lg border border-emerald-200 overflow-hidden">
                      {matchingPhoneCustomers.slice(0, 3).map((match) => (
                        <div
                          key={match.id}
                          className="p-2 flex items-center justify-between gap-2 hover:bg-emerald-50/80 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {match.name}
                            </p>
                            <p className="text-[11px] text-slate-500 font-mono truncate">
                              📞 {match.phone} {match.addresses?.[0] ? `• 📍 ${match.addresses[0].neighborhood}` : ''}
                            </p>
                          </div>

                          <button
                            id={`autofill-btn-${match.id}`}
                            type="button"
                            onClick={() => handleAutoFillCustomer(match, 'tarjeta')}
                            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-[11px] font-bold shadow-xs flex items-center gap-1 shrink-0 transition-all cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            <span>Autorellenar</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  Correo Electrónico (Opcional)
                </label>
                <input
                  id="client-email-input"
                  type="email"
                  placeholder="cliente@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-2.5">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <FileText className="w-3 h-3 text-slate-400" />
                Notas & Preferencias (Ej. "Aderezo siempre aparte", "Alergia a nuez")
              </label>
              <input
                id="client-notes-input"
                type="text"
                placeholder="Preferencias del cliente..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Section 2: Primary Delivery Address */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 text-emerald-800">
                <MapPin className="w-3.5 h-3.5" />
                2. Dirección de Envío Principal
              </h3>
              
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded text-[11px]">
                {['Casa', 'Oficina', 'Gimnasio', 'Otro'].map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setPrimaryLabel(lbl)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
                      primaryLabel === lbl ? 'bg-white shadow-sm text-emerald-800' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Calle y Número Exterior/Interior
                </label>
                <input
                  id="primary-street-input"
                  type="text"
                  placeholder="Ej. Calle Pelaxilla #45"
                  value={primaryStreet}
                  onChange={(e) => setPrimaryStreet(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Colonia / Barrio / Fraccionamiento
                </label>
                <input
                  id="primary-neighborhood-input"
                  type="text"
                  placeholder="Ej. Barrio San Sebastián / Indeco"
                  value={primaryNeighborhood}
                  onChange={(e) => setPrimaryNeighborhood(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-2.5">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Referencias Exactas de Entrega
              </label>
              <textarea
                id="primary-references-input"
                rows={2}
                placeholder="Ej. Casa de 2 pisos color verde con portón café, timbre blanco junto a la miscelánea El Sol..."
                value={primaryReferences}
                onChange={(e) => setPrimaryReferences(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none resize-none"
              />
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Section 3: Alternate Delivery Addresses */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 text-emerald-800">
                <Navigation className="w-3.5 h-3.5" />
                3. Direcciones de Envío Alternas
              </h3>
              
              <button
                id="add-alternate-address-btn"
                type="button"
                onClick={handleAddAlternateAddress}
                className="flex items-center gap-1 px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                + Dirección Alterna
              </button>
            </div>

            {alternateAddresses.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-lg p-3 text-center text-xs text-slate-400">
                No hay direcciones alternas registradas. Pica en "+ Dirección Alterna" para registrar oficina, consultorio, etc.
              </div>
            ) : (
              <div className="space-y-2.5">
                {alternateAddresses.map((alt, index) => (
                  <div key={alt.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 relative space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                        📍 Dirección Alterna #{index + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          value={alt.label}
                          onChange={(e) => handleUpdateAlternateAddress(alt.id, 'label', e.target.value)}
                          className="bg-white border border-slate-200 rounded text-[11px] px-2 py-0.5 font-semibold text-slate-700 focus:outline-none"
                        >
                          <option value="Oficina">Oficina</option>
                          <option value="Trabajo">Trabajo</option>
                          <option value="Gimnasio">Gimnasio</option>
                          <option value="Consultorio">Consultorio</option>
                          <option value="Casa Familia">Casa Familia</option>
                          <option value="Otro">Otro</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRemoveAlternateAddress(alt.id)}
                          className="text-rose-500 hover:text-rose-700 p-1"
                          title="Eliminar dirección alterna"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Calle y número..."
                        value={alt.street}
                        onChange={(e) => handleUpdateAlternateAddress(alt.id, 'street', e.target.value)}
                        className="bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Colonia / Fraccionamiento..."
                        value={alt.neighborhood}
                        onChange={(e) => handleUpdateAlternateAddress(alt.id, 'neighborhood', e.target.value)}
                        className="bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="Referencias de entrega..."
                      value={alt.references}
                      onChange={(e) => handleUpdateAlternateAddress(alt.id, 'references', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons at bottom of form */}
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
            <button
              id="save-and-order-btn"
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveAndContinue(true)}
              className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
            >
              {isSaving ? (
                <span>Guardando...</span>
              ) : (
                <>
                  <span>Registrar y Capturar Pedido (Pág 2)</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              id="save-only-btn"
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveAndContinue(false)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-slate-300 transition-colors"
            >
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              <span>Solo Guardar</span>
            </button>
          </div>

        </div>

        {/* Right Column: Interactive Leaflet Map & Delivery Route Estimator */}
        <div className="lg:col-span-6 bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col space-y-3">
          
          {/* Map Header & Controls */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 text-emerald-800">
                <Compass className="w-3.5 h-3.5" />
                Ubicación en Mapa de Pedido (Zaachila & Xoxo)
              </h3>
              <p className="text-[11px] text-slate-500">
                Haz clic o arrastra el marcador naranja 📍 para fijar el punto exacto de entrega
              </p>
            </div>

            {/* Map Layer Switcher (Calles vs Satélite) */}
            <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-semibold border border-slate-200 shadow-inner">
              <button
                type="button"
                onClick={() => handleToggleMapLayer('streets')}
                className={`px-2 py-1 rounded transition-all ${
                  mapLayer === 'streets' ? 'bg-white shadow text-emerald-800 font-bold' : 'text-slate-600'
                }`}
              >
                Calles
              </button>
              <button
                type="button"
                onClick={() => handleToggleMapLayer('satellite')}
                className={`px-2 py-1 rounded transition-all ${
                  mapLayer === 'satellite' ? 'bg-white shadow text-emerald-800 font-bold' : 'text-slate-600'
                }`}
              >
                🛰️ Satélite
              </button>
            </div>
          </div>

          {/* Quick preset zone pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              Zonas Rápidas:
            </span>
            {PRESET_LOCATIONS.map((loc) => (
              <button
                key={loc.name}
                type="button"
                onClick={() => handleFlyToPreset(loc.coords)}
                className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-100 hover:text-emerald-900 border border-slate-200 rounded text-[10px] font-semibold text-slate-700 whitespace-nowrap transition-colors"
                title={loc.desc}
              >
                {loc.name}
              </button>
            ))}
          </div>

          {/* Leaflet Map Stage Container */}
          <div className="relative flex-1 min-h-[300px] sm:min-h-[360px] rounded-xl overflow-hidden border border-slate-200 shadow-inner">
            <div ref={mapContainerRef} className="w-full h-full" style={{ zIndex: 1 }} />

            {/* Overlay Info Card on Map */}
            <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm border border-slate-200 p-2.5 rounded-lg shadow-md text-xs z-10 space-y-1 max-w-[200px]">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                <span>Distancia a Sucursal:</span>
                <span className="text-emerald-700 font-mono">{distanceKm} km</span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                <span>Costo Flete Estimado:</span>
                <span className="text-emerald-700 font-mono">${estimatedDeliveryFee} MXN</span>
              </div>
              <div className="text-[9px] text-slate-400 font-mono truncate">
                Lat: {selectedCoords[0].toFixed(4)}, Lng: {selectedCoords[1].toFixed(4)}
              </div>
            </div>
          </div>

          {/* Logistics Summary Pill */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold">
                🛵
              </div>
              <div>
                <p className="font-bold text-emerald-950">Sucursal de Despacho: {branch.name}</p>
                <p className="text-[11px] text-emerald-800">
                  Entrega aproximada en {Math.round(distanceKm * 5 + 15)} mins • Radio de cobertura disponible
                </p>
              </div>
            </div>

            <button
              onClick={() => handleSaveAndContinue(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs shadow transition-all"
            >
              Continuar al Pedido →
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
