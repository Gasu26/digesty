import type { ImageMetadata } from 'astro:assets';
import tallarinesImg from '../assets/images/plato-fideos-zanahoria.jpg';
import polloImg from '../assets/images/plato-pollo-arroz.jpg';
import cremaImg from '../assets/images/dishes/crema-zapallo.jpg';
import pescadoImg from '../assets/images/dishes/pescado-camote.jpg';
import quinoaImg from '../assets/images/dishes/bowl-quinoa.jpg';
import pavoImg from '../assets/images/dishes/pechuga-pavo-camote.jpg';

export type Nutrition = {
  /** Energy in kcal per serving. */
  calories: number;
  /** Protein in grams per serving. */
  protein: number;
  /** Carbohydrates in grams per serving. */
  carbs: number;
  /** Fat in grams per serving. */
  fat: number;
};

export type Dish = {
  /** Stable internal identifier (also used by the cart). */
  id: string;
  /** Optional food photo. Must be imported from src/assets/images. */
  photo?: ImageMetadata;
  name: string;
  description: string;
  /** Main ingredients shown on the card. */
  ingredients: string[];
  /** Referential nutritional values per serving. */
  nutrition: Nutrition;
  /** Explicit allergens. An empty array means "no identified allergens". */
  allergens: string[];
  /** Price in US dollars (source value). Displayed in soles via `formatSoles`. */
  price: number;
  /** Whether the dish is currently available. */
  available: boolean;
  /** Conditions or diets this dish is gentle with. */
  suitableFor: string[];
  /** Short dietary labels shown as tags. */
  tags: string[];
};

/** Conditions used in the questionnaire and catalog filters. */
export const digestiveConditions = [
  'Gastritis',
  'Colon irritable',
  'Reflujo',
  'Intolerancia a la lactosa',
  'Celiaquía',
];

/** Common allergens shown in the questionnaire. Matches the menu allergens. */
export const commonAllergens = ['Gluten', 'Trigo', 'Pescado', 'Mariscos', 'Lácteos', 'Soya'];

/** Common intolerances shown in the questionnaire. */
export const commonIntolerances = ['Lactosa', 'Gluten', 'Fructosa', 'FODMAPs'];

/** Dietary preferences shown in the questionnaire. */
export const dietaryPreferences = ['Vegetariano', 'Vegano', 'Alto en proteína', 'Bajo en grasa'];

export const menu: Dish[] = [
  {
    id: 'tallarines-zanahoria',
    photo: tallarinesImg,
    name: 'Tallarines con zanahoria al vapor',
    description:
      'Tallarines suaves acompañados de zanahoria al vapor. Un almuerzo ligero, sin salsas irritantes.',
    ingredients: ['Tallarines', 'Zanahoria al vapor', 'Aceite de oliva', 'Orégano seco'],
    nutrition: { calories: 420, protein: 12, carbs: 68, fat: 10 },
    allergens: ['Gluten', 'Trigo'],
    price: 4.66,
    available: true,
    suitableFor: ['Gastritis leve', 'Reflujo'],
    tags: ['Vegetariano', 'Bajo en grasa'],
  },
  {
    id: 'pollo-arroz-verduras',
    photo: polloImg,
    name: 'Pollo al vapor con arroz y verduras',
    description:
      'Pechuga de pollo al vapor con arroz blanco, zanahoria y pimiento. Proteína de alto valor biológico.',
    ingredients: ['Pechuga de pollo', 'Arroz blanco', 'Zanahoria', 'Pimiento'],
    nutrition: { calories: 510, protein: 32, carbs: 62, fat: 12 },
    allergens: [],
    price: 4.99,
    available: true,
    suitableFor: ['Gastritis', 'Colon irritable'],
    tags: ['Alto en proteína', 'Sin gluten'],
  },
  {
    id: 'crema-zapallo',
    photo: cremaImg,
    name: 'Crema de zapallo sin lácteos',
    description:
      'Crema suave de zapallo con un toque de jengibre, sin lácteos ni cebolla. Ideal para días fríos.',
    ingredients: ['Zapallo', 'Jengibre fresco', 'Caldo de pollo', 'Aceite de oliva'],
    nutrition: { calories: 280, protein: 8, carbs: 42, fat: 9 },
    allergens: [],
    price: 3.99,
    available: false,
    suitableFor: ['Intolerancia a la lactosa', 'Colon irritable'],
    tags: ['Sin lactosa', 'Bajo FODMAP'],
  },
  {
    id: 'pescado-camote',
    photo: pescadoImg,
    name: 'Pescado a la plancha con camote',
    description:
      'Filete de pescado blanco a la plancha con puré de camote y espinaca salteada sin ajo.',
    ingredients: ['Pescado blanco', 'Camote', 'Espinaca', 'Aceite de oliva'],
    nutrition: { calories: 460, protein: 28, carbs: 48, fat: 14 },
    allergens: ['Pescado'],
    price: 5.49,
    available: true,
    suitableFor: ['Gastritis', 'Colon irritable'],
    tags: ['Alto en proteína', 'Sin gluten'],
  },
  {
    id: 'bowl-quinoa',
    photo: quinoaImg,
    name: 'Bowl de quinoa con vegetales',
    description:
      'Quinoa cocida con zucchini, zanahoria y un toque de limón. Equilibrado y fácil de digerir.',
    ingredients: ['Quinoa', 'Zucchini', 'Zanahoria', 'Limón'],
    nutrition: { calories: 390, protein: 11, carbs: 64, fat: 8 },
    allergens: [],
    price: 4.66,
    available: true,
    suitableFor: ['Celiaquía', 'Intolerancia a la lactosa'],
    tags: ['Sin gluten', 'Vegano'],
  },
  {
    id: 'pechuga-pavo-camote',
    photo: pavoImg,
    name: 'Pechuga de pavo con puré de camote',
    description:
      'Pavo horneado acompañado de puré de camote y brócoli al vapor. Alto en proteína y suave.',
    ingredients: ['Pechuga de pavo', 'Camote', 'Brócoli', 'Aceite de oliva'],
    nutrition: { calories: 480, protein: 35, carbs: 50, fat: 10 },
    allergens: [],
    price: 4.99,
    available: true,
    suitableFor: ['Gastritis', 'Reflujo'],
    tags: ['Alto en proteína', 'Sin gluten'],
  },
];
