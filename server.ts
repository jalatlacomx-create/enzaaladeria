import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// Type definitions for backend data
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
  label: string; // 'Casa', 'Oficina', 'Gimnasio'
  street: string;
  neighborhood: string;
  references: string;
  coords: [number, number];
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
  stock: number; // in stockUnit
  stockUnit: 'g' | 'ml' | 'pza';
  minStock: number;
  costPerUnit: number;
  extraPrice: number;
  portionSize: number; // typical portion size deducted per order
  isAvailable: boolean;
  branchId: string; // 'zaachila' | 'xoxo' | 'all'
  emoji?: string;
}

export interface CustomSaladItem {
  id: string;
  name: string;
  size: 'Mediana (750ml)' | 'Grande (1000ml)' | 'Bowl Proteico' | 'Wrap Artesanal' | 'Poke Oaxaqueño';
  basePrice: number;
  bases: string[]; // ingredient IDs
  proteins: string[];
  standards: string[];
  premiums: string[];
  dressings: string[];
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
  notes?: string;
}

// Initial Data Seed
const branches: Branch[] = [
  {
    id: 'zaachila',
    name: 'EnZaaladeria Zaachila (Matriz)',
    code: 'ZAA',
    address: 'Calle Coquiza #12, Barrio del Niño, Villa de Zaachila, Oaxaca',
    phone: '+52 951 234 5678',
    coords: [16.9535, -96.7485],
    color: '#10b981', // Emerald
    deliveryBaseFee: 25,
    deliveryPerKm: 7,
  },
  {
    id: 'xoxo',
    name: 'EnZaaladeria Xoxocotlán',
    code: 'XOX',
    address: 'Av. Guadalupe Hinojosa #405, Santa Cruz Xoxocotlán, Oaxaca',
    phone: '+52 951 876 5432',
    coords: [17.0270, -96.7320],
    color: '#f97316', // Orange
    deliveryBaseFee: 30,
    deliveryPerKm: 8,
  },
];

const initialCustomers: Customer[] = [
  {
    id: 'cust-1',
    name: 'Lic. Mariana Morales',
    phone: '9511234567',
    email: 'mariana.morales@oax.mx',
    totalOrders: 14,
    notes: 'Cliente VIP - Aderezo siempre aparte',
    addresses: [
      {
        id: 'addr-1',
        label: 'Casa Zaachila',
        street: 'Calle Pelaxilla #45, Barrio San Sebastián',
        neighborhood: 'Zaachila Centro',
        references: 'Casa de 2 pisos portón café junto a la miscelánea El Sol',
        coords: [16.9560, -96.7460],
      },
      {
        id: 'addr-2',
        label: 'Consultorio Xoxo',
        street: 'Calzada de los Deportes #108',
        neighborhood: 'Fracc. Indeco Xoxo',
        references: 'Frente al parque infantil, timbre blanco',
        coords: [17.0290, -96.7350],
      },
    ],
  },
  {
    id: 'cust-2',
    name: 'Carlos Benítez Juárez',
    phone: '9519876543',
    email: 'carlos.bj@gmail.com',
    totalOrders: 8,
    notes: 'Paga con transferencia SPEI',
    addresses: [
      {
        id: 'addr-3',
        label: 'Oficina Gubernamental',
        street: 'Calle Francisco I. Madero #22',
        neighborhood: 'Santa Cruz Xoxocotlán Centro',
        references: 'Edificio de cristales azules, piso 2',
        coords: [17.0245, -96.7310],
      },
    ],
  },
  {
    id: 'cust-3',
    name: 'Dra. Andrea Vasconcelos',
    phone: '9515551234',
    totalOrders: 5,
    addresses: [
      {
        id: 'addr-4',
        label: 'Gimnasio Fitness Park',
        street: 'Carretera Zaachila-Cuilapam Km 2',
        neighborhood: 'La Trinidad',
        references: 'Entregar en recepción del gym',
        coords: [16.9680, -96.7550],
      },
    ],
  },
];

const initialIngredients: Ingredient[] = [
  // BASES
  { id: 'ing-1', name: 'Lechuga Romana Hidropónica', category: 'base', stock: 4500, stockUnit: 'g', minStock: 1000, costPerUnit: 0.08, extraPrice: 15, portionSize: 80, isAvailable: true, branchId: 'all', emoji: '🥬' },
  { id: 'ing-2', name: 'Espinaca Baby Orgánica', category: 'base', stock: 3200, stockUnit: 'g', minStock: 800, costPerUnit: 0.12, extraPrice: 18, portionSize: 70, isAvailable: true, branchId: 'all', emoji: '🍃' },
  { id: 'ing-3', name: 'Kale Oaxaqueño Fresco', category: 'base', stock: 1800, stockUnit: 'g', minStock: 500, costPerUnit: 0.15, extraPrice: 20, portionSize: 60, isAvailable: true, branchId: 'all', emoji: '🥗' },
  { id: 'ing-4', name: 'Quinoa Oaxaqueña al Vapor', category: 'base', stock: 2400, stockUnit: 'g', minStock: 600, costPerUnit: 0.20, extraPrice: 22, portionSize: 90, isAvailable: true, branchId: 'all', emoji: '🌾' },
  { id: 'ing-5', name: 'Arroz Integral & Chía', category: 'base', stock: 3000, stockUnit: 'g', minStock: 800, costPerUnit: 0.09, extraPrice: 15, portionSize: 100, isAvailable: true, branchId: 'all', emoji: '🍚' },

  // PROTEÍNAS
  { id: 'ing-6', name: 'Pechuga de Pollo a las Finas Hierbas', category: 'protein', stock: 5500, stockUnit: 'g', minStock: 1200, costPerUnit: 0.25, extraPrice: 35, portionSize: 120, isAvailable: true, branchId: 'all', emoji: '🍗' },
  { id: 'ing-7', name: 'Pollo al Chipotle & Miel de Agave', category: 'protein', stock: 4200, stockUnit: 'g', minStock: 1000, costPerUnit: 0.28, extraPrice: 35, portionSize: 120, isAvailable: true, branchId: 'all', emoji: '🌶️' },
  { id: 'ing-8', name: 'Quesillo Artesanal Zaachila Asado', category: 'protein', stock: 3800, stockUnit: 'g', minStock: 1000, costPerUnit: 0.30, extraPrice: 32, portionSize: 100, isAvailable: true, branchId: 'all', emoji: '🧀' },
  { id: 'ing-9', name: 'Atún Sellado con Ajonjolí Negro', category: 'protein', stock: 2100, stockUnit: 'g', minStock: 600, costPerUnit: 0.55, extraPrice: 48, portionSize: 100, isAvailable: true, branchId: 'all', emoji: '🐟' },
  { id: 'ing-10', name: 'Salmón Ahumado Noruego', category: 'protein', stock: 1200, stockUnit: 'g', minStock: 400, costPerUnit: 0.85, extraPrice: 55, portionSize: 80, isAvailable: true, branchId: 'all', emoji: '🍣' },
  { id: 'ing-11', name: 'Tofu Orgánico Marinado en Soya y Jengibre', category: 'protein', stock: 2600, stockUnit: 'g', minStock: 600, costPerUnit: 0.22, extraPrice: 28, portionSize: 110, isAvailable: true, branchId: 'all', emoji: '🧈' },
  { id: 'ing-12', name: 'Huevo Cocido de Libre Pastoreo (2 pzas)', category: 'protein', stock: 65, stockUnit: 'pza', minStock: 20, costPerUnit: 6.0, extraPrice: 20, portionSize: 2, isAvailable: true, branchId: 'all', emoji: '🥚' },

  // TOPPINGS ESTÁNDAR
  { id: 'ing-13', name: 'Jitomate Cherry Dulce', category: 'standard', stock: 3500, stockUnit: 'g', minStock: 800, costPerUnit: 0.08, extraPrice: 12, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🍅' },
  { id: 'ing-14', name: 'Pepino Persa en Rodajas', category: 'standard', stock: 4000, stockUnit: 'g', minStock: 900, costPerUnit: 0.05, extraPrice: 10, portionSize: 50, isAvailable: true, branchId: 'all', emoji: '🥒' },
  { id: 'ing-15', name: 'Zanahoria Rallada Crujiente', category: 'standard', stock: 3000, stockUnit: 'g', minStock: 700, costPerUnit: 0.04, extraPrice: 10, portionSize: 40, isAvailable: true, branchId: 'all', emoji: '🥕' },
  { id: 'ing-16', name: 'Choclo Dulce Desgranado', category: 'standard', stock: 2800, stockUnit: 'g', minStock: 600, costPerUnit: 0.07, extraPrice: 12, portionSize: 40, isAvailable: true, branchId: 'all', emoji: '🌽' },
  { id: 'ing-17', name: 'Garbanzos Horneados con Pimentón', category: 'standard', stock: 2500, stockUnit: 'g', minStock: 500, costPerUnit: 0.09, extraPrice: 12, portionSize: 35, isAvailable: true, branchId: 'all', emoji: '🧆' },
  { id: 'ing-18', name: 'Cebolla Morada Encurtida al Limón', category: 'standard', stock: 2200, stockUnit: 'g', minStock: 400, costPerUnit: 0.06, extraPrice: 10, portionSize: 30, isAvailable: true, branchId: 'all', emoji: '🧅' },
  { id: 'ing-19', name: 'Pimiento Morrón Asado', category: 'standard', stock: 1900, stockUnit: 'g', minStock: 400, costPerUnit: 0.10, extraPrice: 14, portionSize: 35, isAvailable: true, branchId: 'all', emoji: '🫑' },
  { id: 'ing-20', name: 'Aceitunas Negras Rebanadas', category: 'standard', stock: 1500, stockUnit: 'g', minStock: 350, costPerUnit: 0.14, extraPrice: 15, portionSize: 30, isAvailable: true, branchId: 'all', emoji: '🫒' },
  { id: 'ing-21', name: 'Manzana Verde en Cubitos', category: 'standard', stock: 2500, stockUnit: 'g', minStock: 600, costPerUnit: 0.09, extraPrice: 12, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🍏' },
  { id: 'ing-22', name: 'Champiñones Frescos Laminados', category: 'standard', stock: 1600, stockUnit: 'g', minStock: 400, costPerUnit: 0.13, extraPrice: 14, portionSize: 35, isAvailable: true, branchId: 'all', emoji: '🍄' },

  // TOPPINGS PREMIUM
  { id: 'ing-23', name: 'Aguacate Hass de Oaxaca (1/2 pza)', category: 'premium', stock: 45, stockUnit: 'pza', minStock: 15, costPerUnit: 12.0, extraPrice: 25, portionSize: 1, isAvailable: true, branchId: 'all', emoji: '🥑' },
  { id: 'ing-24', name: 'Nuez Pecana Caramelizada', category: 'premium', stock: 1400, stockUnit: 'g', minStock: 300, costPerUnit: 0.35, extraPrice: 22, portionSize: 25, isAvailable: true, branchId: 'all', emoji: '🥜' },
  { id: 'ing-25', name: 'Almendras Tostadas Fileteadas', category: 'premium', stock: 1600, stockUnit: 'g', minStock: 350, costPerUnit: 0.30, extraPrice: 20, portionSize: 25, isAvailable: true, branchId: 'all', emoji: '🌰' },
  { id: 'ing-26', name: 'Semillas de Girasol & Calabaza', category: 'premium', stock: 1800, stockUnit: 'g', minStock: 400, costPerUnit: 0.20, extraPrice: 18, portionSize: 25, isAvailable: true, branchId: 'all', emoji: '🌻' },
  { id: 'ing-27', name: 'Arándanos Deshidratados Dulces', category: 'premium', stock: 2000, stockUnit: 'g', minStock: 400, costPerUnit: 0.22, extraPrice: 18, portionSize: 30, isAvailable: true, branchId: 'all', emoji: '🫐' },
  { id: 'ing-28', name: 'Queso de Cabra Artesanal', category: 'premium', stock: 1100, stockUnit: 'g', minStock: 300, costPerUnit: 0.40, extraPrice: 26, portionSize: 35, isAvailable: true, branchId: 'all', emoji: '🧀' },
  { id: 'ing-29', name: 'Queso Feta Griego', category: 'premium', stock: 950, stockUnit: 'g', minStock: 250, costPerUnit: 0.45, extraPrice: 28, portionSize: 35, isAvailable: true, branchId: 'all', emoji: '🧀' },

  // ADEREZOS ARTESANALES
  { id: 'ing-30', name: 'Cilantro, Limón & Aceite de Oliva Extra Virgen', category: 'dressing', stock: 3500, stockUnit: 'ml', minStock: 800, costPerUnit: 0.10, extraPrice: 14, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🌿' },
  { id: 'ing-31', name: 'Mostaza Antigua & Miel de Abeja de la Sierra', category: 'dressing', stock: 3000, stockUnit: 'ml', minStock: 700, costPerUnit: 0.12, extraPrice: 15, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🍯' },
  { id: 'ing-32', name: 'Ranch Cremoso de Yogurt Griego & Eneldo', category: 'dressing', stock: 2800, stockUnit: 'ml', minStock: 600, costPerUnit: 0.14, extraPrice: 16, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🥛' },
  { id: 'ing-33', name: 'Vinagreta Balsámica con Frutos Rojos Oaxaqueños', category: 'dressing', stock: 3200, stockUnit: 'ml', minStock: 700, costPerUnit: 0.13, extraPrice: 15, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🍇' },
  { id: 'ing-34', name: 'Chipotle Ahumado & Aguacate Cremoso', category: 'dressing', stock: 2900, stockUnit: 'ml', minStock: 600, costPerUnit: 0.15, extraPrice: 16, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🥑' },
  { id: 'ing-35', name: 'Cacahuate Tostado, Sésamo & Soja', category: 'dressing', stock: 2200, stockUnit: 'ml', minStock: 500, costPerUnit: 0.16, extraPrice: 16, portionSize: 45, isAvailable: true, branchId: 'all', emoji: '🥜' },

  // BEBIDAS & POSTRES
  { id: 'ing-36', name: 'Agua Fresca de Jamaica Natural con Romero (500ml)', category: 'drink', stock: 40, stockUnit: 'pza', minStock: 10, costPerUnit: 10.0, extraPrice: 32, portionSize: 1, isAvailable: true, branchId: 'all', emoji: '🌺' },
  { id: 'ing-37', name: 'Horchata Oaxaqueña con Melón y Nuez (500ml)', category: 'drink', stock: 35, stockUnit: 'pza', minStock: 10, costPerUnit: 14.0, extraPrice: 38, portionSize: 1, isAvailable: true, branchId: 'all', emoji: '🥥' },
  { id: 'ing-38', name: 'Kombucha Artesanal Maracuyá & Jengibre', category: 'drink', stock: 25, stockUnit: 'pza', minStock: 8, costPerUnit: 25.0, extraPrice: 55, portionSize: 1, isAvailable: true, branchId: 'all', emoji: '🍹' },
  { id: 'ing-39', name: 'Pudín de Chía con Mango y Leche de Almendras', category: 'dessert', stock: 18, stockUnit: 'pza', minStock: 5, costPerUnit: 18.0, extraPrice: 48, portionSize: 1, isAvailable: true, branchId: 'all', emoji: '🥭' },
];

let orders: Order[] = [
  {
    id: 'ord-101',
    folio: 'ZAA-1001',
    branchId: 'zaachila',
    createdAt: new Date(Date.now() - 14 * 60000).toISOString(),
    status: 'en_cocina',
    statusHistory: [
      { status: 'pendiente', timestamp: new Date(Date.now() - 14 * 60000).toISOString() },
      { status: 'en_cocina', timestamp: new Date(Date.now() - 10 * 60000).toISOString() },
    ],
    customer: {
      id: 'cust-1',
      name: 'Lic. Mariana Morales',
      phone: '9511234567',
      address: initialCustomers[0].addresses[0],
    },
    deliveryType: 'domicilio',
    deliveryInfo: {
      distanceKm: 2.3,
      estimatedMinutes: 22,
      deliveryFee: 39,
      destinationCoords: [16.9560, -96.7460],
      driverName: 'Pedro López (Moto 02)',
      driverPhone: '9514443322',
    },
    items: [
      {
        id: 'item-1',
        type: 'salad',
        name: 'Ensalada Zaachila Verde Grande',
        details: 'Lechuga + Espinaca | Pollo a las Hierbas | Aguacate Hass, Jitomate Cherry, Quesillo, Nueces | Aderezo Cilantro & Limón',
        price: 155,
        quantity: 1,
        ingredientDeductions: [
          { ingredientId: 'ing-1', amount: 80 },
          { ingredientId: 'ing-2', amount: 70 },
          { ingredientId: 'ing-6', amount: 120 },
          { ingredientId: 'ing-8', amount: 100 },
          { ingredientId: 'ing-13', amount: 45 },
          { ingredientId: 'ing-23', amount: 1 },
          { ingredientId: 'ing-24', amount: 25 },
          { ingredientId: 'ing-30', amount: 45 },
        ],
      },
      {
        id: 'item-2',
        type: 'drink',
        name: 'Horchata Oaxaqueña con Melón y Nuez (500ml)',
        price: 38,
        quantity: 1,
        ingredientDeductions: [{ ingredientId: 'ing-37', amount: 1 }],
      },
    ],
    subtotal: 193,
    deliveryFee: 39,
    discount: 0,
    total: 232,
    payment: {
      method: 'efectivo',
      paidAmount: 300,
      change: 68,
      status: 'pendiente',
    },
    notes: 'Por favor no timbrar fuerte, bebé durmiendo. Tocar la puerta.',
  },
  {
    id: 'ord-102',
    folio: 'XOX-2001',
    branchId: 'xoxo',
    createdAt: new Date(Date.now() - 7 * 60000).toISOString(),
    status: 'pendiente',
    statusHistory: [
      { status: 'pendiente', timestamp: new Date(Date.now() - 7 * 60000).toISOString() },
    ],
    customer: {
      id: 'cust-2',
      name: 'Carlos Benítez Juárez',
      phone: '9519876543',
      address: initialCustomers[1].addresses[0],
    },
    deliveryType: 'domicilio',
    deliveryInfo: {
      distanceKm: 1.8,
      estimatedMinutes: 18,
      deliveryFee: 30,
      destinationCoords: [17.0245, -96.7310],
    },
    items: [
      {
        id: 'item-3',
        type: 'salad',
        name: 'Bowl Proteico Salmón & Quinoa',
        details: 'Quinoa Oaxaqueña | Salmón Ahumado | Aguacate, Garbanzos, Edamames, Pepino | Aderezo Cacahuate & Sésamo',
        price: 185,
        quantity: 1,
        ingredientDeductions: [
          { ingredientId: 'ing-4', amount: 90 },
          { ingredientId: 'ing-10', amount: 80 },
          { ingredientId: 'ing-14', amount: 50 },
          { ingredientId: 'ing-17', amount: 35 },
          { ingredientId: 'ing-23', amount: 1 },
          { ingredientId: 'ing-35', amount: 45 },
        ],
      },
    ],
    subtotal: 185,
    deliveryFee: 30,
    discount: 0,
    total: 215,
    payment: {
      method: 'spei',
      status: 'pagado',
      speiReference: 'ENZ-892401',
    },
    notes: 'Entregar en recepción piso 2.',
  },
  {
    id: 'ord-103',
    folio: 'ZAA-1002',
    branchId: 'zaachila',
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
    status: 'en_ruta',
    statusHistory: [
      { status: 'pendiente', timestamp: new Date(Date.now() - 25 * 60000).toISOString() },
      { status: 'en_cocina', timestamp: new Date(Date.now() - 21 * 60000).toISOString() },
      { status: 'listo', timestamp: new Date(Date.now() - 10 * 60000).toISOString() },
      { status: 'en_ruta', timestamp: new Date(Date.now() - 5 * 60000).toISOString() },
    ],
    customer: {
      id: 'cust-3',
      name: 'Dra. Andrea Vasconcelos',
      phone: '9515551234',
      address: initialCustomers[2].addresses[0],
    },
    deliveryType: 'domicilio',
    deliveryInfo: {
      distanceKm: 3.4,
      estimatedMinutes: 25,
      deliveryFee: 49,
      destinationCoords: [16.9680, -96.7550],
      driverName: 'Rodrigo Méndez (Moto 01)',
      driverPhone: '9513337788',
    },
    items: [
      {
        id: 'item-4',
        type: 'salad',
        name: 'Wrap Artesanal Pollo Chipotle',
        details: 'Espinaca | Pollo Chipotle | Quesillo Zaachila, Aguacate, Jitomate | Vinagreta Balsámica',
        price: 135,
        quantity: 2,
        ingredientDeductions: [
          { ingredientId: 'ing-2', amount: 140 },
          { ingredientId: 'ing-7', amount: 240 },
          { ingredientId: 'ing-8', amount: 200 },
          { ingredientId: 'ing-23', amount: 2 },
          { ingredientId: 'ing-33', amount: 90 },
        ],
      },
      {
        id: 'item-5',
        type: 'drink',
        name: 'Agua Fresca de Jamaica Natural con Romero (500ml)',
        price: 32,
        quantity: 2,
        ingredientDeductions: [{ ingredientId: 'ing-36', amount: 2 }],
      },
    ],
    subtotal: 334,
    deliveryFee: 49,
    discount: 0,
    total: 383,
    payment: {
      method: 'tarjeta',
      status: 'pagado',
    },
  },
];

let ingredients: Ingredient[] = [...initialIngredients];
let customers: Customer[] = [...initialCustomers];

let recipes: DishRecipe[] = [
  {
    id: 'recipe-1',
    name: 'César Suprema Zaachila',
    category: 'Ensaladas',
    description: 'Lechuga romana hidropónica, pechuga de pollo a las hierbas, crutones de pan artesanal al ajo, jitomate cherry y aderezo César artesanal.',
    basePrice: 145,
    costPrice: 48.5,
    isAvailable: true,
    size: 'Grande (1000ml)',
    tag: 'Más Vendida',
    emoji: '🥗',
    portions: [
      { ingredientId: 'ing-1', ingredientName: 'Lechuga Romana Hidropónica', amount: 80, unit: 'g', category: 'base' },
      { ingredientId: 'ing-6', ingredientName: 'Pechuga de Pollo a las Finas Hierbas', amount: 120, unit: 'g', category: 'protein' },
      { ingredientId: 'ing-13', ingredientName: 'Crutones de Pan Artesanal al Ajo', amount: 30, unit: 'g', category: 'standard' },
      { ingredientId: 'ing-15', ingredientName: 'Jitomate Cherry Dulce', amount: 45, unit: 'g', category: 'standard' },
      { ingredientId: 'ing-31', ingredientName: 'Aderezo César Artesanal', amount: 45, unit: 'ml', category: 'dressing' },
    ],
  },
  {
    id: 'recipe-2',
    name: 'Tuxtepecana Tropical',
    category: 'Ensaladas',
    description: 'Mix de espinaca baby y lechuga, pollo al chipotle & miel, manzana verde en cubitos, arándanos dulces, nuez pecana y vinagreta balsámica de frutos rojos.',
    basePrice: 155,
    costPrice: 54.0,
    isAvailable: true,
    size: 'Grande (1000ml)',
    tag: 'Especialidad',
    emoji: '🍍',
    portions: [
      { ingredientId: 'ing-1', ingredientName: 'Lechuga Romana Hidropónica', amount: 40, unit: 'g', category: 'base' },
      { ingredientId: 'ing-2', ingredientName: 'Espinaca Baby Orgánica', amount: 40, unit: 'g', category: 'base' },
      { ingredientId: 'ing-7', ingredientName: 'Pollo al Chipotle & Miel de Agave', amount: 120, unit: 'g', category: 'protein' },
      { ingredientId: 'ing-21', ingredientName: 'Manzana Verde en Cubitos', amount: 45, unit: 'g', category: 'standard' },
      { ingredientId: 'ing-26', ingredientName: 'Arándanos Deshidratados Dulces', amount: 30, unit: 'g', category: 'premium' },
      { ingredientId: 'ing-23', ingredientName: 'Nuez Pecana Caramelizada', amount: 25, unit: 'g', category: 'premium' },
      { ingredientId: 'ing-35', ingredientName: 'Vinagreta Balsámica con Frutos Rojos', amount: 45, unit: 'ml', category: 'dressing' },
    ],
  },
  {
    id: 'recipe-3',
    name: 'Mediterránea Zaachila',
    category: 'Ensaladas',
    description: 'Kale y lechuga fresca, quesillo artesanal asado, aceitunas negras, pepino persa, jitomate cherry, garbanzos horneados y aderezo de cilantro y limón.',
    basePrice: 150,
    costPrice: 51.2,
    isAvailable: true,
    size: 'Grande (1000ml)',
    tag: 'Vegetariana',
    emoji: '🫒',
    portions: [
      { ingredientId: 'ing-1', ingredientName: 'Lechuga Romana Hidropónica', amount: 40, unit: 'g', category: 'base' },
      { ingredientId: 'ing-3', ingredientName: 'Kale Oaxaqueño Fresco', amount: 40, unit: 'g', category: 'base' },
      { ingredientId: 'ing-8', ingredientName: 'Quesillo Artesanal Zaachila Asado', amount: 100, unit: 'g', category: 'protein' },
      { ingredientId: 'ing-16', ingredientName: 'Pepino Persa en Rodajas', amount: 50, unit: 'g', category: 'standard' },
      { ingredientId: 'ing-20', ingredientName: 'Aceitunas Negras Rebanadas', amount: 30, unit: 'g', category: 'standard' },
      { ingredientId: 'ing-14', ingredientName: 'Garbanzos Horneados con Pimentón', amount: 35, unit: 'g', category: 'standard' },
      { ingredientId: 'ing-32', ingredientName: 'Cilantro, Limón & Aceite de Oliva', amount: 45, unit: 'ml', category: 'dressing' },
    ],
  },
];

// SSE Clients List for real-time synchronization across terminals
interface SSEClient {
  id: string;
  res: Response;
  branchId?: string;
}
let sseClients: SSEClient[] = [];

export function broadcastSSE(type: string, data: any) {
  const payload = `data: ${JSON.stringify({ type, data, timestamp: new Date().toISOString() })}\n\n`;
  sseClients.forEach((client) => {
    try {
      client.res.write(payload);
    } catch (e) {
      console.error('Error broadcasting SSE to client:', client.id);
    }
  });
}

// REST API Endpoints

// Health Check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'EnZaaladeria POS & ERP Backend', timestamp: new Date().toISOString() });
});

// Server-Sent Events Endpoint
app.get('/api/events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const clientId = `client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const newClient: SSEClient = { id: clientId, res };
  sseClients.push(newClient);

  // Send initial ping and connection confirmation
  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', clientId, branchesCount: branches.length })}\n\n`);

  req.on('close', () => {
    sseClients = sseClients.filter((c) => c.id !== clientId);
  });
});

// Branches
app.get('/api/branches', (req: Request, res: Response) => {
  res.json(branches);
});

// Customers
app.get('/api/customers', (req: Request, res: Response) => {
  res.json(customers);
});

app.post('/api/customers', (req: Request, res: Response) => {
  const { firstName, lastNamePaternal, lastNameMaternal, phone, email, notes, addresses } = req.body;
  const fullName = [firstName, lastNamePaternal, lastNameMaternal].filter(Boolean).join(' ') || req.body.name || 'Cliente Sin Nombre';

  const newCustomer: Customer = {
    id: `cust-${Date.now()}`,
    name: fullName,
    firstName: firstName || '',
    lastNamePaternal: lastNamePaternal || '',
    lastNameMaternal: lastNameMaternal || '',
    phone: phone || '',
    email: email || '',
    notes: notes || '',
    addresses: addresses || [],
    totalOrders: 0,
    totalSpent: 0,
    createdAt: new Date().toISOString(),
  };
  customers.unshift(newCustomer);
  broadcastSSE('CUSTOMER_CREATED', newCustomer);
  res.status(201).json(newCustomer);
});

app.put('/api/customers/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const index = customers.findIndex((c) => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Customer not found' });
  }
  const updated = { ...customers[index], ...req.body };
  if (req.body.firstName || req.body.lastNamePaternal || req.body.lastNameMaternal) {
    const fn = req.body.firstName !== undefined ? req.body.firstName : customers[index].firstName;
    const lp = req.body.lastNamePaternal !== undefined ? req.body.lastNamePaternal : customers[index].lastNamePaternal;
    const lm = req.body.lastNameMaternal !== undefined ? req.body.lastNameMaternal : customers[index].lastNameMaternal;
    updated.name = [fn, lp, lm].filter(Boolean).join(' ') || updated.name;
  }
  customers[index] = updated;
  broadcastSSE('CUSTOMER_UPDATED', customers[index]);
  res.json(customers[index]);
});

// Clients Aliases
app.get('/api/clients', (req: Request, res: Response) => {
  res.json(customers);
});
app.post('/api/clients', (req: Request, res: Response) => {
  const { firstName, lastNamePaternal, lastNameMaternal, phone, email, notes, addresses } = req.body;
  const fullName = [firstName, lastNamePaternal, lastNameMaternal].filter(Boolean).join(' ') || req.body.name || 'Cliente Sin Nombre';

  const newCustomer: Customer = {
    id: `cust-${Date.now()}`,
    name: fullName,
    firstName: firstName || '',
    lastNamePaternal: lastNamePaternal || '',
    lastNameMaternal: lastNameMaternal || '',
    phone: phone || '',
    email: email || '',
    notes: notes || '',
    addresses: addresses || [],
    totalOrders: 0,
    totalSpent: 0,
    createdAt: new Date().toISOString(),
  };
  customers.unshift(newCustomer);
  broadcastSSE('CUSTOMER_CREATED', newCustomer);
  res.status(201).json(newCustomer);
});
app.put('/api/clients/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const index = customers.findIndex((c) => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Customer not found' });
  }
  customers[index] = { ...customers[index], ...req.body };
  broadcastSSE('CUSTOMER_UPDATED', customers[index]);
  res.json(customers[index]);
});

// Recipes & Dishes Endpoints
app.get('/api/recipes', (req: Request, res: Response) => {
  res.json(recipes);
});

app.post('/api/recipes', (req: Request, res: Response) => {
  const body = req.body;
  const newRecipe: DishRecipe = {
    id: `recipe-${Date.now()}`,
    name: body.name || 'Nueva Ensalada',
    category: body.category || 'Ensaladas',
    description: body.description || '',
    basePrice: Number(body.basePrice || 140),
    costPrice: Number(body.costPrice || 0),
    isAvailable: body.isAvailable !== undefined ? body.isAvailable : true,
    emoji: body.emoji || '🥗',
    tag: body.tag || 'Nueva',
    size: body.size || 'Grande (1000ml)',
    portions: body.portions || [],
  };
  recipes.unshift(newRecipe);
  broadcastSSE('RECIPE_CREATED', newRecipe);
  res.status(201).json(newRecipe);
});

app.put('/api/recipes/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const index = recipes.findIndex((r) => r.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Recipe not found' });
  }
  recipes[index] = { ...recipes[index], ...req.body };
  broadcastSSE('RECIPE_UPDATED', recipes[index]);
  res.json(recipes[index]);
});

app.delete('/api/recipes/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  recipes = recipes.filter((r) => r.id !== id);
  broadcastSSE('RECIPE_DELETED', { id });
  res.json({ success: true, id });
});

// Ingredients & Inventory
app.get('/api/ingredients', (req: Request, res: Response) => {
  res.json(ingredients);
});

app.get('/api/toppings', (req: Request, res: Response) => {
  res.json(ingredients);
});

app.patch('/api/toppings/:id/toggle', (req: Request, res: Response) => {
  const { id } = req.params;
  const index = ingredients.findIndex((i) => i.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Topping not found' });
  }
  ingredients[index].isAvailable = !ingredients[index].isAvailable;
  broadcastSSE('INGREDIENT_UPDATED', ingredients[index]);
  res.json(ingredients[index]);
});

app.get('/api/inventory', (req: Request, res: Response) => {
  res.json(ingredients);
});

app.post('/api/inventory/restock', (req: Request, res: Response) => {
  const { ingredientId, amount } = req.body;
  const index = ingredients.findIndex((i) => i.id === ingredientId);
  if (index === -1) {
    return res.status(404).json({ error: 'Ingredient not found' });
  }
  ingredients[index].stock += Number(amount || 1000);
  broadcastSSE('STOCK_ADJUSTED', { ingredient: ingredients[index], reason: 'Restock manual' });
  res.json(ingredients[index]);
});

app.put('/api/ingredients/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const index = ingredients.findIndex((i) => i.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Ingredient not found' });
  }
  ingredients[index] = { ...ingredients[index], ...req.body };
  broadcastSSE('INGREDIENT_UPDATED', ingredients[index]);
  res.json(ingredients[index]);
});

app.post('/api/inventory/adjust', (req: Request, res: Response) => {
  const { ingredientId, deltaAmount, reason, newStock } = req.body;
  const index = ingredients.findIndex((i) => i.id === ingredientId);
  if (index === -1) {
    return res.status(404).json({ error: 'Ingredient not found' });
  }
  if (newStock !== undefined) {
    ingredients[index].stock = Math.max(0, Number(newStock));
  } else if (deltaAmount !== undefined) {
    ingredients[index].stock = Math.max(0, ingredients[index].stock + Number(deltaAmount));
  }
  broadcastSSE('STOCK_ADJUSTED', { ingredient: ingredients[index], reason });
  res.json(ingredients[index]);
});

// Orders
app.get('/api/orders', (req: Request, res: Response) => {
  const { branchId, status } = req.query;
  let filtered = [...orders];
  if (branchId) {
    filtered = filtered.filter((o) => o.branchId === branchId);
  }
  if (status) {
    filtered = filtered.filter((o) => o.status === status);
  }
  res.json(filtered);
});

app.post('/api/orders', (req: Request, res: Response) => {
  const body = req.body;
  const branch = branches.find((b) => b.id === body.branchId) || branches[0];
  const countBranch = orders.filter((o) => o.branchId === branch.id).length + 1001;
  const folio = `${branch.code}-${countBranch}`;

  const newOrder: Order = {
    id: `ord-${Date.now()}`,
    folio,
    branchId: body.branchId || 'zaachila',
    createdAt: new Date().toISOString(),
    status: 'pendiente',
    statusHistory: [{ status: 'pendiente', timestamp: new Date().toISOString(), note: 'Pedido recibido en caja/POS' }],
    customer: body.customer,
    deliveryType: body.deliveryType || 'para_llevar',
    tableNumber: body.tableNumber,
    deliveryInfo: body.deliveryInfo,
    items: body.items || [],
    subtotal: body.subtotal || 0,
    deliveryFee: body.deliveryFee || 0,
    discount: body.discount || 0,
    total: body.total || 0,
    payment: body.payment || { method: 'efectivo', status: 'pendiente' },
    notes: body.notes || '',
  };

  // Automatically deduct stock for ingredients in this order
  newOrder.items.forEach((item) => {
    if (item.ingredientDeductions && Array.isArray(item.ingredientDeductions)) {
      item.ingredientDeductions.forEach((deduction) => {
        const ingIndex = ingredients.findIndex((i) => i.id === deduction.ingredientId);
        if (ingIndex !== -1) {
          ingredients[ingIndex].stock = Math.max(0, ingredients[ingIndex].stock - deduction.amount);
        }
      });
    }
  });

  // Update customer order count if customer exists
  if (body.customer?.phone) {
    const custIndex = customers.findIndex((c) => c.phone === body.customer.phone);
    if (custIndex !== -1) {
      customers[custIndex].totalOrders = (customers[custIndex].totalOrders || 0) + 1;
    }
  }

  orders.unshift(newOrder);

  // Broadcast to all terminals: POS, KDS in Kitchen, Delivery Map, ERP
  broadcastSSE('ORDER_CREATED', newOrder);
  broadcastSSE('ALL_INGREDIENTS_SYNC', ingredients);

  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, driverName, driverPhone, note } = req.body;
  const index = orders.findIndex((o) => o.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }

  orders[index].status = status as OrderStatus;
  orders[index].statusHistory.push({
    status: status as OrderStatus,
    timestamp: new Date().toISOString(),
    note: note || `Estado actualizado a ${status}`,
  });

  if (driverName || driverPhone) {
    if (!orders[index].deliveryInfo) {
      orders[index].deliveryInfo = {
        distanceKm: 1,
        estimatedMinutes: 20,
        deliveryFee: 25,
        destinationCoords: [16.9535, -96.7485],
      };
    }
    if (driverName) orders[index].deliveryInfo!.driverName = driverName;
    if (driverPhone) orders[index].deliveryInfo!.driverPhone = driverPhone;
  }

  broadcastSSE('ORDER_STATUS_CHANGED', orders[index]);
  res.json(orders[index]);
});

app.patch('/api/orders/:id/payment', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, paidAmount, change } = req.body;
  const index = orders.findIndex((o) => o.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (status) orders[index].payment.status = status;
  if (paidAmount !== undefined) orders[index].payment.paidAmount = paidAmount;
  if (change !== undefined) orders[index].payment.change = change;

  broadcastSSE('ORDER_PAYMENT_UPDATED', orders[index]);
  res.json(orders[index]);
});

// Geocoding Proxy / Reverse geocoding helper (using OpenStreetMap Nominatim with Oaxaca bounds)
app.get('/api/geocode/search', async (req: Request, res: Response) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  try {
    const query = `${encodeURIComponent(String(q))}, Oaxaca, Mexico`;
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=5&countrycodes=mx`, {
      headers: {
        'User-Agent': 'EnZaaladeriaPOS/1.0 (Zaachila-Xoxocotlan-Oaxaca)',
      },
    });
    if (!response.ok) return res.json([]);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.json([]);
  }
});

app.get('/api/geocode/reverse', async (req: Request, res: Response) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.json({ display_name: 'Ubicación seleccionada' });
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, {
      headers: {
        'User-Agent': 'EnZaaladeriaPOS/1.0 (Zaachila-Xoxocotlan-Oaxaca)',
      },
    });
    if (!response.ok) return res.json({ display_name: `Coords: ${Number(lat).toFixed(4)}, ${Number(lon).toFixed(4)}` });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.json({ display_name: `Coords: ${Number(lat).toFixed(4)}, ${Number(lon).toFixed(4)}` });
  }
});

// Start Server with Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🥗 EnZaaladeria POS & ERP backend running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
