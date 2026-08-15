import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { 
  MapPin, 
  Layers, 
  Search, 
  Navigation, 
  Compass, 
  ExternalLink, 
  Check, 
  X, 
  Clock, 
  Bike, 
  AlertCircle,
  Loader2
} from 'lucide-react';
import { Branch, CustomerAddress } from '../../types';
import { api } from '../../services/api';

interface DeliveryMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  branch: Branch;
  initialCoords?: [number, number];
  initialAddress?: Partial<CustomerAddress>;
  onConfirmLocation: (locationData: {
    address: CustomerAddress;
    distanceKm: number;
    estimatedMinutes: number;
    deliveryFee: number;
  }) => void;
}

export const DeliveryMapModal: React.FC<DeliveryMapModalProps> = ({
  isOpen,
  onClose,
  branch,
  initialCoords,
  initialAddress,
  onConfirmLocation,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const branchMarkerRef = useRef<L.Marker | null>(null);
  const clientMarkerRef = useRef<L.Marker | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Map state
  const [mapMode, setMapMode] = useState<'streets' | 'satellite'>('streets');
  const [clientCoords, setClientCoords] = useState<[number, number]>(
    initialCoords || [branch.coords[0] + 0.005, branch.coords[1] + 0.005]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Address fields
  const [label, setLabel] = useState(initialAddress?.label || 'Casa');
  const [street, setStreet] = useState(initialAddress?.street || '');
  const [neighborhood, setNeighborhood] = useState(initialAddress?.neighborhood || '');
  const [references, setReferences] = useState(initialAddress?.references || '');

  // Computed metrics
  const [distanceKm, setDistanceKm] = useState(1.5);
  const [estimatedMinutes, setEstimatedMinutes] = useState(20);
  const [deliveryFee, setDeliveryFee] = useState(branch.deliveryBaseFee);

  // Distance calculation helper (Haversine with road multiplier)
  const calculateDistanceAndFee = (destLat: number, destLng: number) => {
    const [origLat, origLng] = branch.coords;
    const R = 6371; // Earth radius in km
    const dLat = ((destLat - origLat) * Math.PI) / 180;
    const dLon = ((destLng - origLng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((origLat * Math.PI) / 180) *
        Math.cos((destLat * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const straightDist = R * c;
    
    // Winding factor for Mexican streets / local towns
    const roadDist = Math.max(0.4, Number((straightDist * 1.3).toFixed(1)));
    
    // Delivery fee logic: Base fee covers up to 3km, then +$7/km
    let fee = branch.deliveryBaseFee;
    if (roadDist > 3.0) {
      const extraKm = Math.ceil(roadDist - 3.0);
      fee += extraKm * branch.deliveryPerKm;
    }

    // Time estimate: 12 mins kitchen prep + 3.5 mins per road km
    const timeEst = Math.round(12 + roadDist * 3.5);

    setDistanceKm(roadDist);
    setEstimatedMinutes(timeEst);
    setDeliveryFee(fee);

    return { roadDist, fee, timeEst };
  };

  // Reverse geocode when marker is dropped/dragged
  const handleReverseGeocode = async (lat: number, lon: number) => {
    setIsReverseGeocoding(true);
    try {
      const data = await api.reverseGeocode(lat, lon);
      if (data && data.address) {
        const road = data.address.road || data.address.pedestrian || data.address.suburb || '';
        const houseNum = data.address.house_number ? ` #${data.address.house_number}` : '';
        const suburb = data.address.neighbourhood || data.address.suburb || data.address.village || data.address.town || data.address.city || 'Oaxaca';
        
        if (road) setStreet(`${road}${houseNum}`);
        if (suburb) setNeighborhood(suburb);
      }
    } catch (e) {
      console.warn('Reverse geocode error', e);
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  // Initialize and manage Leaflet map
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    // Fix default Leaflet icon paths
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const initialCenter = clientCoords || branch.coords;

    // Create Map
    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: 15,
      zoomControl: false,
    });
    mapInstanceRef.current = map;

    // Add zoom control to top-right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Add Tile Layer
    const streetTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    });
    streetTiles.addTo(map);
    tileLayerRef.current = streetTiles;

    // Custom Icon for Branch Kitchen (Emerald Badge)
    const branchIcon = L.divIcon({
      className: 'custom-branch-marker',
      html: `
        <div style="background-color: ${branch.color}; width: 38px; height: 38px; border-radius: 50%; border: 3px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 15px rgba(0,0,0,0.5); transform: translate(-50%, -50%);">
          <span style="font-size: 20px;">🥗</span>
        </div>
      `,
      iconSize: [0, 0],
    });

    const branchMarker = L.marker(branch.coords, { icon: branchIcon })
      .addTo(map)
      .bindPopup(`<b>${branch.name}</b><br/>Dark Kitchen & Despacho<br/>${branch.address}`);
    branchMarkerRef.current = branchMarker;

    // Delivery Coverage Radius Circle
    const radiusCircle = L.circle(branch.coords, {
      radius: 6000, // 6km delivery zone
      color: branch.color,
      fillColor: branch.color,
      fillOpacity: 0.08,
      weight: 1.5,
      dashArray: '5, 5',
    }).addTo(map);
    radiusCircleRef.current = radiusCircle;

    // Custom Glowing Orange Draggable Pin for Client
    const clientIcon = L.divIcon({
      className: 'custom-client-marker',
      html: `
        <div style="position: relative; transform: translate(-50%, -100%);">
          <div style="background: #f97316; width: 36px; height: 36px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 20px rgba(249, 115, 22, 0.7);">
            <span style="transform: rotate(45deg); font-size: 16px;">📍</span>
          </div>
          <div style="position: absolute; bottom: -8px; left: 50%; transform: translateX(-50%); width: 12px; height: 4px; background: rgba(0,0,0,0.4); border-radius: 50%; filter: blur(1px);"></div>
        </div>
      `,
      iconSize: [0, 0],
    });

    const clientMarker = L.marker(clientCoords, {
      icon: clientIcon,
      draggable: true,
      autoPan: true,
    }).addTo(map);
    clientMarkerRef.current = clientMarker;

    // Initial metrics & line
    calculateDistanceAndFee(clientCoords[0], clientCoords[1]);
    const routePoly = L.polyline([branch.coords, clientCoords], {
      color: '#f97316',
      weight: 3,
      opacity: 0.85,
      dashArray: '8, 8',
    }).addTo(map);
    routePolylineRef.current = routePoly;

    // Marker Drag Events
    clientMarker.on('drag', (e: any) => {
      const pos = e.target.getLatLng();
      if (routePolylineRef.current) {
        routePolylineRef.current.setLatLngs([branch.coords, [pos.lat, pos.lng]]);
      }
    });

    clientMarker.on('dragend', (e: any) => {
      const pos = e.target.getLatLng();
      const newCoords: [number, number] = [pos.lat, pos.lng];
      setClientCoords(newCoords);
      calculateDistanceAndFee(pos.lat, pos.lng);
      handleReverseGeocode(pos.lat, pos.lng);
    });

    // Map Click to move pin directly
    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      const newCoords: [number, number] = [lat, lng];
      clientMarker.setLatLng(newCoords);
      if (routePolylineRef.current) {
        routePolylineRef.current.setLatLngs([branch.coords, newCoords]);
      }
      setClientCoords(newCoords);
      calculateDistanceAndFee(lat, lng);
      handleReverseGeocode(lat, lng);
    });

    // Initial reverse geocode if no address provided
    if (!initialAddress?.street) {
      handleReverseGeocode(clientCoords[0], clientCoords[1]);
    }

    // Force map re-render
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [isOpen, branch.id]);

  // Switch between Streets and Satellite Tile Layers
  const handleLayerSwitch = (mode: 'streets' | 'satellite') => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    setMapMode(mode);
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    let newLayer: L.TileLayer;
    if (mode === 'satellite') {
      // High-resolution Esri World Imagery
      newLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
          maxZoom: 19,
        }
      );
    } else {
      // CartoDB Voyager crisp street view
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

  // Search Address with OpenStreetMap Nominatim
  const handleSearchAddress = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await api.searchAddress(searchQuery);
      setSearchResults(results);
    } catch (e) {
      console.warn(e);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (res: any) => {
    const lat = parseFloat(res.lat);
    const lon = parseFloat(res.lon);
    if (!mapInstanceRef.current || !clientMarkerRef.current) return;

    const newCoords: [number, number] = [lat, lon];
    setClientCoords(newCoords);
    clientMarkerRef.current.setLatLng(newCoords);
    if (routePolylineRef.current) {
      routePolylineRef.current.setLatLngs([branch.coords, newCoords]);
    }
    mapInstanceRef.current.setView(newCoords, 17);
    calculateDistanceAndFee(lat, lon);
    
    // Populate address info
    setStreet(res.display_name.split(',')[0] || searchQuery);
    setNeighborhood(res.display_name.split(',')[1]?.trim() || '');
    setSearchResults([]);
  };

  // Live GPS locator button
  const handleUseLiveGPS = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocalización no soportada en este navegador');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLoading(false);
        const { latitude, longitude } = position.coords;
        const newCoords: [number, number] = [latitude, longitude];
        setClientCoords(newCoords);

        if (mapInstanceRef.current && clientMarkerRef.current) {
          clientMarkerRef.current.setLatLng(newCoords);
          if (routePolylineRef.current) {
            routePolylineRef.current.setLatLngs([branch.coords, newCoords]);
          }
          mapInstanceRef.current.setView(newCoords, 17);
        }
        calculateDistanceAndFee(latitude, longitude);
        handleReverseGeocode(latitude, longitude);
      },
      (err) => {
        setGpsLoading(false);
        setGpsError('No se pudo obtener la ubicación GPS precisa. Arrastra el marcador naranja manualmente.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Google Maps Direct Route link for driver
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${branch.coords[0]},${branch.coords[1]}&destination=${clientCoords[0]},${clientCoords[1]}&travelmode=driving`;

  const handleConfirm = () => {
    const finalAddress: CustomerAddress = {
      id: initialAddress?.id || `addr-${Date.now()}`,
      label: label || 'Casa',
      street: street || 'Ubicación seleccionada en mapa',
      neighborhood: neighborhood || 'Zaachila / Xoxocotlán',
      references: references || '',
      coords: clientCoords,
    };

    onConfirmLocation({
      address: finalAddress,
      distanceKm,
      estimatedMinutes,
      deliveryFee,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div id="delivery-map-modal" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white border border-slate-200 w-full max-w-5xl rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-700">
              <Navigation className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                Geolocalización & Ubicación Exacta de Entrega
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-200 text-emerald-800 font-medium">
                  Desde {branch.name}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Arrastra el marcador naranja <span className="text-orange-600 font-bold">📍</span> hasta el techo o puerta exacta del cliente
              </p>
            </div>
          </div>

          <button
            id="close-map-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Map + Address Sidebar */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          
          {/* Map Area */}
          <div className="relative flex-1 min-h-[340px] lg:min-h-[460px] bg-slate-100">
            
            {/* Map Container */}
            <div ref={mapContainerRef} className="w-full h-full z-0" />

            {/* Top Map Controls Overlay */}
            <div className="absolute top-3 left-3 right-14 z-10 flex flex-col sm:flex-row gap-2">
              
              {/* Address Search Bar */}
              <div className="relative flex-1">
                <div className="flex items-center bg-white/95 backdrop-blur-md border border-slate-300 rounded-lg px-3 py-1.5 shadow-md">
                  <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                  <input
                    id="map-search-input"
                    type="text"
                    placeholder="Buscar calle, colonia o referencia en Zaachila/Xoxo..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchAddress()}
                    className="bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none w-full"
                  />
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 text-orange-500 animate-spin" />
                  ) : (
                    <button
                      onClick={handleSearchAddress}
                      className="text-xs bg-orange-500 hover:bg-orange-600 text-white font-bold px-2.5 py-1 rounded-md transition-colors ml-1 cursor-pointer"
                    >
                      Buscar
                    </button>
                  )}
                </div>

                {/* Autocomplete Results Dropdown */}
                {searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden z-20 max-h-48 overflow-y-auto">
                    {searchResults.map((res, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectSearchResult(res)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-0 text-xs text-slate-700 flex items-start gap-2 transition-colors cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{res.display_name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Layer Switcher & GPS Buttons */}
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Streets / Satellite Toggle */}
                <div className="bg-white/95 backdrop-blur-md border border-slate-300 p-1 rounded-lg flex items-center gap-1 shadow-md">
                  <button
                    onClick={() => handleLayerSwitch('streets')}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      mapMode === 'streets'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Calles</span>
                  </button>
                  <button
                    onClick={() => handleLayerSwitch('satellite')}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      mapMode === 'satellite'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Satélite HD</span>
                  </button>
                </div>

                {/* GPS Live Button */}
                <button
                  id="gps-live-btn"
                  onClick={handleUseLiveGPS}
                  disabled={gpsLoading}
                  title="Obtener ubicación GPS actual"
                  className="bg-white/95 backdrop-blur-md border border-slate-300 hover:border-orange-500 text-orange-600 hover:text-orange-700 p-2 rounded-lg shadow-md flex items-center justify-center transition-all cursor-pointer"
                >
                  {gpsLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                  ) : (
                    <Navigation className="w-4 h-4" />
                  )}
                </button>
              </div>

            </div>

            {/* Bottom Map Badge: Live Coords & Google Maps link */}
            <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
              <div className="bg-white/90 backdrop-blur-md border border-slate-200 px-3 py-1.5 rounded-lg text-[11px] text-slate-700 shadow-md pointer-events-auto flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                <span className="font-mono font-medium">
                  {clientCoords[0].toFixed(5)}, {clientCoords[1].toFixed(5)}
                </span>
                {isReverseGeocoding && (
                  <span className="text-slate-500 italic">Identificando calle...</span>
                )}
              </div>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/95 backdrop-blur-md border border-slate-200 hover:border-emerald-500 text-emerald-700 hover:text-emerald-800 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md pointer-events-auto flex items-center gap-1.5 transition-all"
              >
                <span>Abrir en Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {gpsError && (
              <div className="absolute bottom-12 left-3 right-3 z-20 bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3 py-2 rounded-lg shadow-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{gpsError}</span>
              </div>
            )}

          </div>

          {/* Right Sidebar: Distance Metrics & Address Info */}
          <div className="w-full lg:w-80 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 p-4 flex flex-col justify-between overflow-y-auto">
            
            <div className="space-y-3.5">
              
              {/* Calculated Metrics Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Cálculo Logístico Automático
                </span>
                
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <Bike className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                    <div className="text-xs font-bold text-slate-800">{distanceKm} km</div>
                    <div className="text-[10px] text-slate-500">Distancia</div>
                  </div>

                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <Clock className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                    <div className="text-xs font-bold text-slate-800">~{estimatedMinutes} min</div>
                    <div className="text-[10px] text-slate-500">Tiempo Est.</div>
                  </div>

                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <span className="text-sm font-bold text-emerald-700 block mb-0.5">$</span>
                    <div className="text-xs font-bold text-emerald-700">${deliveryFee}</div>
                    <div className="text-[10px] text-slate-500">Envío</div>
                  </div>
                </div>
              </div>

              {/* Address Form */}
              <div className="space-y-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Tipo de Ubicación
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['Casa', 'Trabajo', 'Otro'].map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLabel(l)}
                        className={`py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          label === l
                            ? 'bg-orange-50 border-orange-500 text-orange-700'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Calle y Número
                  </label>
                  <input
                    id="address-street-input"
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Ej. Calle Coquiza #12"
                    className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Colonia / Barrio / Municipio
                  </label>
                  <input
                    id="address-neighborhood-input"
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Ej. Barrio del Niño, Zaachila"
                    className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Referencias para el Repartidor
                  </label>
                  <textarea
                    id="address-references-input"
                    rows={2}
                    value={references}
                    onChange={(e) => setReferences(e.target.value)}
                    placeholder="Ej. Portón blanco frente a la tienda de abarrotes, timbre con luz azul"
                    className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none resize-none"
                  />
                </div>
              </div>

            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-200 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2 rounded-lg text-xs font-bold text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                id="confirm-location-btn"
                type="button"
                onClick={handleConfirm}
                className="flex-2 py-2 rounded-lg text-xs font-bold text-slate-900 bg-amber-400 hover:bg-amber-300 shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Confirmar Ubicación (${deliveryFee})</span>
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
