import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { 
  Bike, 
  MapPin, 
  Navigation, 
  ExternalLink, 
  Share2, 
  Phone, 
  Clock, 
  Check, 
  UserCheck, 
  Layers, 
  Compass, 
  ChevronRight,
  AlertCircle,
  MessageSquare
} from 'lucide-react';
import { Order, Branch, OrderStatus } from '../../types';
import { api } from '../../services/api';
import { soundManager } from '../../services/audio';

interface DeliveryModuleProps {
  branch: Branch;
  orders: Order[];
  onOrderStatusUpdate: (orderId: string, status: OrderStatus, driverName?: string, driverPhone?: string) => void;
  onOpenTicket: (order: Order) => void;
}

export const DeliveryModule: React.FC<DeliveryModuleProps> = ({
  branch,
  orders,
  onOrderStatusUpdate,
  onOpenTicket,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const [mapMode, setMapMode] = useState<'streets' | 'satellite'>('streets');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [driverInputName, setDriverInputName] = useState('Pedro López (Moto 02)');
  const [driverInputPhone, setDriverInputPhone] = useState('9514443322');

  // Filter delivery orders
  const deliveryOrders = orders.filter(
    (o) => o.branchId === branch.id && o.deliveryType === 'domicilio'
  );

  const activeDeliveries = deliveryOrders.filter(
    (o) => o.status === 'listo' || o.status === 'en_ruta' || o.status === 'en_cocina' || o.status === 'pendiente'
  );

  // Initialize interactive Leaflet Map for Fleet Overview
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Reset markers
    Object.values(markersRef.current).forEach((m: L.Marker) => m.remove());
    markersRef.current = {};

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: branch.coords,
        zoom: 14,
        zoomControl: false,
      });
      L.control.zoom({ position: 'topright' }).addTo(map);

      const streetTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 19,
      });
      streetTiles.addTo(map);
      tileLayerRef.current = streetTiles;
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Add Branch Dark Kitchen Marker
    const branchIcon = L.divIcon({
      className: 'branch-fleet-marker',
      html: `
        <div style="background-color: ${branch.color}; width: 38px; height: 38px; border-radius: 50%; border: 3px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 15px rgba(0,0,0,0.5); transform: translate(-50%, -50%);">
          <span style="font-size: 20px;">🥗</span>
        </div>
      `,
      iconSize: [0, 0],
    });

    L.marker(branch.coords, { icon: branchIcon })
      .addTo(map)
      .bindPopup(`<b>${branch.name}</b><br/>Base de Despacho & Repartidores`);

    // Add Markers for all active deliveries
    activeDeliveries.forEach((ord) => {
      const coords = ord.deliveryInfo?.destinationCoords || ord.customer.address?.coords;
      if (!coords) return;

      const isEnRuta = ord.status === 'en_ruta';
      const isListo = ord.status === 'listo';

      const clientIcon = L.divIcon({
        className: 'delivery-client-marker',
        html: `
          <div style="position: relative; transform: translate(-50%, -100%);">
            <div style="background: ${isEnRuta ? '#3b82f6' : isListo ? '#10b981' : '#f97316'}; width: 34px; height: 34px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 2.5px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.4);">
              <span style="transform: rotate(45deg); font-size: 14px; font-weight: bold; color: white;">
                ${isEnRuta ? '🛵' : '📍'}
              </span>
            </div>
            <div style="position: absolute; top: -20px; left: 50%; transform: translateX(-50%); background: #1c1917; color: white; font-size: 10px; font-weight: bold; padding: 2px 6px; border-radius: 6px; white-space: nowrap; border: 1px solid #44403c;">
              ${ord.folio}
            </div>
          </div>
        `,
        iconSize: [0, 0],
      });

      const marker = L.marker(coords, { icon: clientIcon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif;">
            <b style="color: #f97316;">${ord.folio} - ${ord.customer.name}</b><br/>
            <span>${ord.customer.address?.street || 'Dirección registrada'}</span><br/>
            <span>Tel: ${ord.customer.phone}</span><br/>
            <b>Total: $${ord.total} MXN</b>
          </div>
        `);

      marker.on('click', () => {
        setSelectedOrder(ord);
      });

      markersRef.current[ord.id] = marker;
    });

    // Auto fit bounds if deliveries exist
    if (activeDeliveries.length > 0) {
      const allCoords: [number, number][] = [
        branch.coords,
        ...activeDeliveries.map((o) => o.deliveryInfo?.destinationCoords || o.customer.address?.coords).filter(Boolean) as [number, number][],
      ];
      map.fitBounds(allCoords, { padding: [50, 50], maxZoom: 16 });
    }

    setTimeout(() => {
      map.invalidateSize();
    }, 200);
  }, [branch.id, activeDeliveries.length]);

  // Switch Layer
  const handleLayerSwitch = (mode: 'streets' | 'satellite') => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    setMapMode(mode);
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    let newLayer: L.TileLayer;
    if (mode === 'satellite') {
      newLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 19,
        }
      );
    } else {
      newLayer = L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
        {
          attribution: '&copy; OpenStreetMap &copy; CARTO',
          maxZoom: 19,
        }
      );
    }
    newLayer.addTo(mapInstanceRef.current);
    tileLayerRef.current = newLayer;
  };

  // Focus specific order on map
  const handleSelectOrder = (ord: Order) => {
    setSelectedOrder(ord);
    const coords = ord.deliveryInfo?.destinationCoords || ord.customer.address?.coords;
    if (coords && mapInstanceRef.current) {
      mapInstanceRef.current.setView(coords, 16);
      markersRef.current[ord.id]?.openPopup();
    }
  };

  // Google Maps navigation url
  const getGoogleMapsUrl = (ord: Order) => {
    const destCoords = ord.deliveryInfo?.destinationCoords || ord.customer.address?.coords || branch.coords;
    return `https://www.google.com/maps/dir/?api=1&origin=${branch.coords[0]},${branch.coords[1]}&destination=${destCoords[0]},${destCoords[1]}&travelmode=driving`;
  };

  // WhatsApp formatted message for driver
  const handleShareWithDriver = (ord: Order) => {
    const mapsLink = getGoogleMapsUrl(ord);
    const text = `🛵 *ENZAALADERIA - NUEVA ENTREGA*\n--------------------------------\n*Folio:* ${ord.folio}\n*Cliente:* ${ord.customer.name}\n*Tel:* ${ord.customer.phone}\n*Dirección:* ${ord.customer.address?.street}, ${ord.customer.address?.neighborhood}\n*Ref:* ${ord.customer.address?.references || 'N/A'}\n--------------------------------\n*Cobrar:* $${ord.payment.method === 'efectivo' ? ord.total : '0 (Ya pagado)'} MXN (${ord.payment.method.toUpperCase()})\n*Ruta GPS en Google Maps:* ${mapsLink}`;
    
    const driverPhone = ord.deliveryInfo?.driverPhone || driverInputPhone;
    const cleanPhone = driverPhone.replace(/\D/g, '');
    const phone = cleanPhone.length === 10 ? `52${cleanPhone}` : cleanPhone;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Update status
  const handleStatusUpdate = async (orderId: string, nextStatus: OrderStatus) => {
    soundManager.playStatusTone();
    try {
      await api.updateOrderStatus(orderId, nextStatus, driverInputName, driverInputPhone);
      onOrderStatusUpdate(orderId, nextStatus, driverInputName, driverInputPhone);
    } catch (e) {
      console.error('Error updating status', e);
    }
  };

  return (
    <div id="delivery-module-container" className="max-w-7xl mx-auto space-y-4">
      
      {/* Top Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              Logística, Reparto & Rutas en Vivo
              <span className="text-xs px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 font-semibold">
                {activeDeliveries.length} Entregas Activas
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Despacho a repartidores con navegación Google Maps y mapa satelital Leaflet
            </p>
          </div>
        </div>

        {/* Layer Switcher */}
        <div className="bg-slate-100 border border-slate-200 p-1 rounded-lg flex items-center gap-1">
          <button
            onClick={() => handleLayerSwitch('streets')}
            className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              mapMode === 'streets'
                ? 'bg-white text-slate-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Calles</span>
          </button>
          <button
            onClick={() => handleLayerSwitch('satellite')}
            className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              mapMode === 'satellite'
                ? 'bg-white text-slate-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Satélite HD</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Map Overview + Right Dispatch List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* LEFT: Leaflet Map (Col 7) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm relative min-h-[460px] lg:min-h-[580px]">
          <div ref={mapContainerRef} className="w-full h-full min-h-[460px] lg:min-h-[580px] z-0" />

          {/* Active stats badge on top-left of map */}
          <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md border border-slate-200 p-2.5 rounded-xl text-xs space-y-1 shadow-sm">
            <div className="flex items-center gap-2 text-slate-800 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Base: {branch.name}</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600 font-mono">
              <span>🔵 En Ruta: {activeDeliveries.filter((o) => o.status === 'en_ruta').length}</span>
              <span>🟢 Listos: {activeDeliveries.filter((o) => o.status === 'listo').length}</span>
            </div>
          </div>
        </div>

        {/* RIGHT: Active Delivery Dispatches List (Col 5) */}
        <div className="lg:col-span-5 space-y-3">
          
          {/* Driver Assignment Form */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-blue-600" />
              Repartidor Activo de Turno
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nombre del Repartidor"
                value={driverInputName}
                onChange={(e) => setDriverInputName(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
              <input
                type="tel"
                placeholder="Teléfono Repartidor"
                value={driverInputPhone}
                onChange={(e) => setDriverInputPhone(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Delivery Orders Cards */}
          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {activeDeliveries.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-400 space-y-2 shadow-sm">
                <Bike className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Sin repartos pendientes</p>
                <p className="text-[11px] text-slate-500">
                  Los pedidos a domicilio generados en el POS aparecerán aquí para despacho inmediato.
                </p>
              </div>
            ) : (
              activeDeliveries.map((ord) => {
                const isSelected = selectedOrder?.id === ord.id;
                const isEnRuta = ord.status === 'en_ruta';
                const isListo = ord.status === 'listo';

                return (
                  <div
                    key={ord.id}
                    onClick={() => handleSelectOrder(ord)}
                    className={`bg-white border rounded-xl p-3.5 shadow-sm transition-all cursor-pointer space-y-2.5 ${
                      isSelected
                        ? 'border-blue-500 ring-1 ring-blue-500'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Header: Folio, Status, Price */}
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-800">{ord.folio}</span>
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                            isEnRuta
                              ? 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse'
                              : isListo
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {ord.status === 'en_ruta' ? '🛵 En Camino' : ord.status === 'listo' ? '✅ Empacado' : '⏳ En Preparación'}
                        </span>
                      </div>

                      <span className="text-xs font-bold text-emerald-700 font-mono">
                        ${ord.total} MXN
                      </span>
                    </div>

                    {/* Customer & Address details */}
                    <div className="text-xs space-y-1 text-slate-600">
                      <div className="font-bold text-slate-800 flex items-center justify-between">
                        <span>{ord.customer.name}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{ord.customer.phone}</span>
                      </div>

                      {ord.customer.address && (
                        <div className="text-[11px] text-slate-500 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-slate-800 font-medium">{ord.customer.address.street}</span>
                            <span>, {ord.customer.address.neighborhood}</span>
                            {ord.customer.address.references && (
                              <p className="text-[10px] text-slate-400 italic mt-0.5">
                                Ref: {ord.customer.address.references}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {ord.deliveryInfo && (
                        <div className="flex items-center gap-3 pt-1 text-[11px] text-blue-700 font-mono font-medium">
                          <span>{ord.deliveryInfo.distanceKm} km</span>
                          <span>•</span>
                          <span>~{ord.deliveryInfo.estimatedMinutes} min</span>
                          <span>•</span>
                          <span>Envío: ${ord.deliveryFee}</span>
                        </div>
                      )}
                    </div>

                    {/* Driver Action Buttons */}
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5">
                      {/* Open Google Maps Button */}
                      <a
                        href={getGoogleMapsUrl(ord)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-emerald-700 hover:text-emerald-800 flex items-center gap-1 text-[11px] font-bold transition-colors"
                        title="Abrir Ruta en Google Maps"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Google Maps</span>
                      </a>

                      {/* WhatsApp Share Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShareWithDriver(ord);
                        }}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-emerald-700 flex items-center gap-1 text-[11px] font-bold transition-colors"
                        title="Enviar datos al WhatsApp del Repartidor"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </button>

                      {/* Status Transition Button */}
                      {ord.status === 'listo' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusUpdate(ord.id, 'en_ruta');
                          }}
                          className="flex-1 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 flex items-center justify-center gap-1 shadow-sm transition-colors"
                        >
                          <Bike className="w-3.5 h-3.5" />
                          <span>Despachar (En Ruta)</span>
                        </button>
                      )}

                      {ord.status === 'en_ruta' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusUpdate(ord.id, 'entregado');
                          }}
                          className="flex-1 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center gap-1 shadow-sm transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Marcar Entregado</span>
                        </button>
                      )}
                    </div>

                  </div>
                );
              })
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
