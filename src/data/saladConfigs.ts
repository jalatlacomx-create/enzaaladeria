import { SaladSizeConfig } from '../types';

export const SALAD_SIZE_CONFIGS: SaladSizeConfig[] = [
  {
    type: 'Mediana (750ml)',
    basePrice: 125,
    includedBases: 2,
    includedProteins: 1,
    includedStandards: 4,
    includedPremiums: 1,
    includedDressings: 1,
    description: 'Perfecta para un almuerzo fresco y equilibrado.',
    icon: '🥗',
  },
  {
    type: 'Grande (1000ml)',
    basePrice: 155,
    includedBases: 2,
    includedProteins: 2,
    includedStandards: 5,
    includedPremiums: 1,
    includedDressings: 1,
    description: 'Super completa y abundante con 2 proteínas incluidas.',
    icon: '🥣',
  },
  {
    type: 'Bowl Proteico',
    basePrice: 175,
    includedBases: 1,
    includedProteins: 2,
    includedStandards: 4,
    includedPremiums: 2,
    includedDressings: 1,
    description: 'Enfocado en alto aporte proteico y grasas saludables.',
    icon: '💪',
  },
  {
    type: 'Wrap Artesanal',
    basePrice: 135,
    includedBases: 1,
    includedProteins: 1,
    includedStandards: 3,
    includedPremiums: 1,
    includedDressings: 1,
    description: 'Envuelto en tortilla artesanal de espinaca o trigo integral.',
    icon: '🌯',
  },
  {
    type: 'Poke Oaxaqueño',
    basePrice: 185,
    includedBases: 2,
    includedProteins: 2,
    includedStandards: 4,
    includedPremiums: 2,
    includedDressings: 1,
    description: 'Base de quinoa/arroz con atún sellado o salmón y quesillo asado.',
    icon: '🍱',
  },
];

export interface PresetBowl {
  id: string;
  name: string;
  category: 'Favoritos' | 'Proteicos' | 'Vegetarianos' | 'Oaxaqueños';
  size: SaladSizeConfig['type'];
  description: string;
  price: number;
  imageEmoji: string;
  bases: string[]; // names or IDs
  proteins: string[];
  standards: string[];
  premiums: string[];
  dressings: string[];
}

export const PRESET_BOWLS: PresetBowl[] = [
  {
    id: 'preset-1',
    name: 'Ensalada Zaachila Verde',
    category: 'Oaxaqueños',
    size: 'Grande (1000ml)',
    description: 'Mix verde, Quesillo asado, pollo a las hierbas, aguacate Hass, nuez y aderezo cilantro-limón.',
    price: 155,
    imageEmoji: '🥗',
    bases: ['Lechuga Romana Hidropónica', 'Espinaca Baby Orgánica'],
    proteins: ['Pechuga de Pollo a las Finas Hierbas', 'Quesillo Artesanal Zaachila Asado'],
    standards: ['Jitomate Cherry Dulce', 'Pepino Persa en Rodajas', 'Zanahoria Rallada Crujiente', 'Cebolla Morada Encurtida al Limón'],
    premiums: ['Aguacate Hass de Oaxaca (1/2 pza)', 'Nuez Pecana Caramelizada'],
    dressings: ['Cilantro, Limón & Aceite de Oliva Extra Virgen'],
  },
  {
    id: 'preset-2',
    name: 'Bowl Proteico Salmón & Quinoa',
    category: 'Proteicos',
    size: 'Bowl Proteico',
    description: 'Quinoa tibia, salmón ahumado, huevo cocido, garbanzos al pimentón, aguacate y aderezo de cacahuate.',
    price: 185,
    imageEmoji: '💪',
    bases: ['Quinoa Oaxaqueña al Vapor'],
    proteins: ['Salmón Ahumado Noruego', 'Huevo Cocido de Libre Pastoreo (2 pzas)'],
    standards: ['Pepino Persa en Rodajas', 'Garbanzos Horneados con Pimentón', 'Jitomate Cherry Dulce', 'Pimiento Morrón Asado'],
    premiums: ['Aguacate Hass de Oaxaca (1/2 pza)', 'Semillas de Girasol & Calabaza'],
    dressings: ['Cacahuate Tostado, Sésamo & Soja'],
  },
  {
    id: 'preset-3',
    name: 'Wrap Pollo Chipotle & Quesillo',
    category: 'Favoritos',
    size: 'Wrap Artesanal',
    description: 'Tortilla de espinaca, pollo chipotle glaseado con miel, quesillo fundido, jitomate y aderezo chipotle.',
    price: 135,
    imageEmoji: '🌯',
    bases: ['Espinaca Baby Orgánica'],
    proteins: ['Pollo al Chipotle & Miel de Agave', 'Quesillo Artesanal Zaachila Asado'],
    standards: ['Jitomate Cherry Dulce', 'Choclo Dulce Desgranado', 'Cebolla Morada Encurtida al Limón'],
    premiums: ['Aguacate Hass de Oaxaca (1/2 pza)'],
    dressings: ['Chipotle Ahumado & Aguacate Cremoso'],
  },
  {
    id: 'preset-4',
    name: 'Bowl Zen Tofu & Frutos Rojos',
    category: 'Vegetarianos',
    size: 'Mediana (750ml)',
    description: 'Kale y espinaca, tofu marinado en soya y jengibre, manzana verde, almendras tostadas y vinagreta de frutos rojos.',
    price: 145,
    imageEmoji: '🌱',
    bases: ['Kale Oaxaqueño Fresco', 'Espinaca Baby Orgánica'],
    proteins: ['Tofu Orgánico Marinado en Soya y Jengibre'],
    standards: ['Manzana Verde en Cubitos', 'Champiñones Frescos Laminados', 'Zanahoria Rallada Crujiente', 'Pepino Persa en Rodajas'],
    premiums: ['Almendras Tostadas Fileteadas', 'Arándanos Deshidratados Dulces'],
    dressings: ['Vinagreta Balsámica con Frutos Rojos Oaxaqueños'],
  },
  {
    id: 'preset-5',
    name: 'Poke Oaxaqueño de Atún Sellado',
    category: 'Oaxaqueños',
    size: 'Poke Oaxaqueño',
    description: 'Arroz integral y chía, atún sellado con costra de ajonjolí negro, aguacate, edamames, aceitunas y aderezo cilantro.',
    price: 185,
    imageEmoji: '🍱',
    bases: ['Arroz Integral & Chía', 'Lechuga Romana Hidropónica'],
    proteins: ['Atún Sellado con Ajonjolí Negro', 'Quesillo Artesanal Zaachila Asado'],
    standards: ['Jitomate Cherry Dulce', 'Pepino Persa en Rodajas', 'Choclo Dulce Desgranado', 'Aceitunas Negras Rebanadas'],
    premiums: ['Aguacate Hass de Oaxaca (1/2 pza)', 'Queso de Cabra Artesanal'],
    dressings: ['Cilantro, Limón & Aceite de Oliva Extra Virgen'],
  },
];
