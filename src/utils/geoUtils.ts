/**
 * Utility functions for Geolocation, Haversine distance, Delivery fee calculation,
 * and Oaxaca region presets for EnZaaladeria.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export const OAXACA_HUBS = {
  zaachila: {
    name: 'EnZaaladeria Zaachila (Matriz)',
    lat: 16.9535,
    lng: -96.7495,
    address: 'Calle Coquiza #12, Barrio del Niño, Villa de Zaachila',
    phone: '+52 951 234 5678',
  },
  xoxocotlan: {
    name: 'EnZaaladeria Xoxocotlán (Express)',
    lat: 17.0268,
    lng: -96.7335,
    address: 'Av. Guadalupe Hinojosa #405, Santa Cruz Xoxocotlán',
    phone: '+52 951 876 5432',
  },
};

export const OAXACA_QUICK_ZONES = [
  { name: 'Centro Zaachila (Parque/Mercado)', lat: 16.9542, lng: -96.7489, zone: 'Zaachila' },
  { name: 'Barrio del Niño, Zaachila', lat: 16.9531, lng: -96.7512, zone: 'Zaachila' },
  { name: 'Barrio San Sebastián, Zaachila', lat: 16.9575, lng: -96.7450, zone: 'Zaachila' },
  { name: 'Cuilápam de Guerrero (Ex-Convento)', lat: 16.9982, lng: -96.7785, zone: 'Área Conurbada' },
  { name: 'Centro Xoxocotlán (Palacio)', lat: 17.0265, lng: -96.7328, zone: 'Xoxocotlán' },
  { name: 'Parque El Tequio / Aeropuerto', lat: 17.0095, lng: -96.7210, zone: 'Xoxocotlán' },
  { name: 'San Antonio de la Cal', lat: 17.0320, lng: -96.7150, zone: 'Área Conurbada' },
  { name: 'Centro Histórico de Oaxaca (Zócalo)', lat: 17.0610, lng: -96.7255, zone: 'Centro de Oaxaca' },
];

/**
 * Calculates Haversine distance in kilometers between two coordinates.
 */
export function calculateHaversineDistance(
  coord1: { lat: number; lng: number } | [number, number],
  coord2: { lat: number; lng: number } | [number, number]
): number {
  const lat1 = Array.isArray(coord1) ? coord1[0] : coord1.lat;
  const lon1 = Array.isArray(coord1) ? coord1[1] : coord1.lng;
  const lat2 = Array.isArray(coord2) ? coord2[0] : coord2.lat;
  const lon2 = Array.isArray(coord2) ? coord2[1] : coord2.lng;

  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10;
}

/**
 * Calculates dynamic delivery fee based on distance:
 * - <= 1.5 km: $20
 * - 1.5 - 3.5 km: $30
 * - 3.5 - 6.0 km: $45
 * - > 6.0 km: $45 + $8/km extra
 */
export function calculateDeliveryFee(distanceKm: number): number {
  if (distanceKm <= 0.2) return 0;
  if (distanceKm <= 1.5) return 20;
  if (distanceKm <= 3.5) return 30;
  if (distanceKm <= 6.0) return 45;
  
  const extraKm = Math.ceil(distanceKm - 6.0);
  return 45 + extraKm * 8;
}

/**
 * Estimates delivery time in minutes based on prep time + driving speed (approx. 25km/h in Oaxaca traffic).
 */
export function calculateEstimatedDeliveryMinutes(distanceKm: number, isRushHour: boolean = false): number {
  const prepTime = 12; // 12 min kitchen prep
  const speedKmPerMin = isRushHour ? 0.35 : 0.45; // ~21 to 27 km/h
  const travelTime = Math.ceil(distanceKm / speedKmPerMin);
  return prepTime + travelTime;
}

/**
 * Builds direct Google Maps navigation URL for motorcycle courier
 */
export function getGoogleMapsNavigationUrl(
  origin: { lat: number; lng: number } | [number, number],
  destination: { lat: number; lng: number } | [number, number]
): string {
  const origLat = Array.isArray(origin) ? origin[0] : origin.lat;
  const origLng = Array.isArray(origin) ? origin[1] : origin.lng;
  const destLat = Array.isArray(destination) ? destination[0] : destination.lat;
  const destLng = Array.isArray(destination) ? destination[1] : destination.lng;

  return `https://www.google.com/maps/dir/?api=1&origin=${origLat},${origLng}&destination=${destLat},${destLng}&travelmode=driving`;
}
