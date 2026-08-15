export interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  coords: [number, number]; // [lat, lng]
  color: string;
  deliveryBaseFee: number;
  deliveryPerKm: number;
}

export interface CustomerAddress {
  id: string;
  label: string; // 'Casa', 'Oficina', 'Gimnasio', etc.
  street: string;
  neighborhood: string;
  references: string;
  coords: [number, number];
  isDefault?: boolean;
}

export interface Customer {
  id: string;
  name: string;
  firstName?: string;
  lastNamePaternal?: string;
  lastNameMaternal?: string;
  phone: string;
  email?: string;
  addresses: CustomerAddress[];
  defaultAddressId?: string;
  notes?: string;
  totalOrders: number;
  totalSpent?: number;
  createdAt?: string;
}

export interface RecipePortion {
  ingredientId: string;
  ingredientName: string;
  amount: number; // in g, ml, pza
  unit: 'g' | 'ml' | 'pza';
  category: string;
}

export interface DishRecipe {
  id: string;
  name: string;
  category: 'Ensaladas' | 'Bowls' | 'Combos' | 'Bebidas' | 'Snacks';
  description: string;
  basePrice: number;
  costPrice?: number;
  isAvailable: boolean;
  emoji?: string;
  tag?: string;
  size?: string;
  portions: RecipePortion[];
}

export interface Ingredient {
  id: string;
  name: string;
  category: 'base' | 'protein' | 'standard' | 'premium' | 'dressing' | 'drink' | 'dessert';
  stock: number; // in stockUnit (g, ml, pza)
  stockUnit: 'g' | 'ml' | 'pza';
  minStock: number;
  costPerUnit: number;
  extraPrice: number;
  portionSize: number;
  isAvailable: boolean;
  branchId: string;
  emoji?: string;
}

export type SaladSizeType = 
  | 'Mediana (750ml)' 
  | 'Grande (1000ml)' 
  | 'Bowl Proteico' 
  | 'Wrap Artesanal' 
  | 'Poke Oaxaqueño';

export interface SaladSizeConfig {
  type: SaladSizeType;
  basePrice: number;
  includedBases: number;
  includedProteins: number;
  includedStandards: number;
  includedPremiums: number;
  includedDressings: number;
  description: string;
  icon: string;
}

export interface CustomSaladItem {
  id: string;
  name: string;
  size: SaladSizeType;
  basePrice: number;
  bases: string[]; // ingredient IDs
  proteins: string[];
  standards: string[];
  premiums: string[];
  dressings: string[];
  allergies?: string[]; // e.g. ['Nueces', 'Lácteos / Queso', 'Gluten / Trigo', 'Cacahuates']
  allergyNotes?: string;
  notes?: string;
  extraCharge: number;
  finalPrice: number;
  quantity: number;
}

export interface OrderItem {
  id: string;
  type: 'salad' | 'drink' | 'dessert' | 'combo';
  name: string;
  details?: string;
  price: number;
  quantity: number;
  allergies?: string[];
  allergyNotes?: string;
  customSalad?: CustomSaladItem;
  ingredientDeductions: { ingredientId: string; amount: number }[];
}

export type OrderStatus = 'pendiente' | 'en_cocina' | 'listo' | 'en_ruta' | 'entregado' | 'cancelado';
export type DeliveryType = 'comer_aqui' | 'para_llevar' | 'domicilio';
export type PaymentMethod = 'efectivo' | 'spei' | 'tarjeta';

export interface Order {
  id: string;
  folio: string;
  branchId: string;
  createdAt: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; timestamp: string; note?: string }[];
  customer: {
    id?: string;
    name: string;
    phone: string;
    address?: CustomerAddress;
  };
  deliveryType: DeliveryType;
  tableNumber?: string;
  deliveryInfo?: {
    distanceKm: number;
    estimatedMinutes: number;
    deliveryFee: number;
    destinationCoords: [number, number];
    driverName?: string;
    driverPhone?: string;
  };
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  payment: {
    method: PaymentMethod;
    paidAmount?: number;
    change?: number;
    status: 'pendiente' | 'pagado';
    speiReference?: string;
  };
  allergies?: string[];
  allergyNotes?: string;
  notes?: string;
}

export type ActiveModule = 
  | 'cliente_registro'   // Pág 1: Registro & Ubicación de Cliente
  | 'pedido_captura'     // Pág 2: Captura de Pedido
  | 'cocina_kds'         // Pág 3: Cocina en Vivo
  | 'insumos_stock'      // Pág 4: Alerta de Insumos y Stock
  | 'menu_recetas'       // Pág 5: Menú, Toppings y Gramajes
  | 'historial_pedidos'  // Pág 6: Historial y Monitoreo de Pedidos
  | 'logistica_rutas'    // Pág 7: Logística y Rutas
  | 'base_clientes'      // Pág 8: Base de Datos de Clientes
  | 'pos' 
  | 'kds' 
  | 'delivery' 
  | 'inventory' 
  | 'reports';

export type AppModule = ActiveModule;

export interface SSEEventPayload {
  type: string;
  data: any;
}

// Domain Model Types (Spanish Nomenclature Specification)
export type Sucursal = 'Zaachila' | 'Xoxocotlán';
export type ZonaOaxaca = 'Zaachila' | 'Xoxocotlán' | 'Área Conurbada' | 'Centro de Oaxaca';
export type EstadoPedido = 'Pendiente' | 'En Cocina' | 'Lista en Mostrador' | 'En Ruta' | 'Entregado' | 'Cancelado';
export type TipoEntrega = 'Comer Aquí' | 'Para Llevar' | 'A Domicilio';
export type MetodoPago = 'Efectivo' | 'Transferencia' | 'Tarjeta';

export interface Coordenadas {
  lat: number;
  lng: number;
}

export interface DireccionAlternativa {
  id_direccion: string;
  alias: string;
  direccion: string;
  referencia: string;
  zona: ZonaOaxaca;
  coordenadas: Coordenadas;
  es_principal: boolean;
}

export interface Cliente {
  id_cliente: string;
  nombre: string;
  telefono: string;
  direccion_principal: string;
  referencia_direccion: string;
  zona: ZonaOaxaca;
  coordenadas: Coordenadas;
  direcciones_alternativas: DireccionAlternativa[];
  total_pedidos: number;
  total_gastado: number;
  saldo_puntos?: number;
  created_at: string;
}

export type CategoriaTopping = 'Bases' | 'Proteínas' | 'Toppings Estándar' | 'Toppings Premium' | 'Aderezos';

export interface ToppingItem {
  id: string;
  nombre: string;
  categoria: CategoriaTopping;
  precio_extra: number;
  disponible: boolean;
  gramaje_por_porcion: number;
  unidad_medida: 'gr' | 'ml' | 'pza';
  alergenos?: string[];
}

export interface PlatilloMenu {
  id: string;
  nombre: string;
  categoria: 'Ensaladas' | 'Bowls' | 'Bebidas' | 'Combos' | 'Snacks';
  descripcion: string;
  precio_base: number;
  max_bases: number;
  max_proteinas: number;
  max_toppings: number;
  max_aderezos: number;
  disponible: boolean;
  imagen_url?: string;
}

export interface ItemPedido {
  id_item: string;
  platillo: PlatilloMenu;
  bases: string[];
  proteinas: string[];
  toppings: string[];
  aderezos: string[];
  extras: { topping: ToppingItem; cantidad: number }[];
  notas_especiales: string;
  precio_unitario: number;
  subtotal: number;
}

export interface Pedido {
  id_pedido: string;
  folio: string;
  fecha_creacion: string;
  cliente: Partial<Cliente>;
  sucursal: Sucursal;
  tipo_entrega: TipoEntrega;
  direccion_entrega?: string;
  referencia_entrega?: string;
  coordenadas_entrega?: Coordenadas;
  zona_entrega?: ZonaOaxaca;
  items: ItemPedido[];
  subtotal: number;
  costo_envio: number;
  descuento: number;
  total: number;
  metodo_pago: MetodoPago;
  monto_recibido?: number;
  cambio?: number;
  comprobante_transferencia?: string;
  estado: EstadoPedido;
  tiempo_estimado_min: number;
  distancia_km?: number;
  tiempo_inicio_cocina?: string;
  tiempo_fin_cocina?: string;
  tiempo_salida_ruta?: string;
  tiempo_entrega?: string;
  notas_pedido?: string;
  repartidor_asignado?: string;
}

export interface Insumo {
  id_insumo: string;
  nombre: string;
  categoria: string;
  stock_actual: number;
  stock_minimo: number;
  unidad: 'gr' | 'ml' | 'pza' | 'kg' | 'lt';
  costo_unitario: number;
  proveedor: string;
  ultima_actualizacion: string;
}

export interface Repartidor {
  id_repartidor: string;
  nombre: string;
  telefono: string;
  vehiculo: 'Moto' | 'Bicicleta' | 'Auto';
  activo: boolean;
  sucursal_base: Sucursal;
  entregas_hoy: number;
}

