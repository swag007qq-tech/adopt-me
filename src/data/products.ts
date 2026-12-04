export type RarityCode = 'M' | 'N' | 'F' | 'R';

export const RARITY_ORDER: RarityCode[] = ['M', 'N', 'F', 'R'];

export const RARITY_BADGES: Record<RarityCode, { label: string; src: string }> = {
  M: { label: 'M', src: '/assets/badge-m.webp' },
  N: { label: 'N', src: '/assets/badge-n.webp' },
  F: { label: 'F', src: '/assets/badge-f.webp' },
  R: { label: 'R', src: '/assets/badge-r.webp' },
};

export interface CatalogSlot {
  id: number;
  name: string;
  price: number;
  stock: number;
  rarities?: RarityCode[];
  imageUrl?: string;
  cartUserCount?: number;
}

export const CATALOG_SLOTS: CatalogSlot[] = [
  { id: 1, name: 'Зелье Ride (Ride Potion)', price: 79, stock: 5, rarities: ['R'] },
  { id: 2, name: 'Единорог (FR Unicorn)', price: 149, stock: 2, rarities: ['F', 'R'] },
  { id: 3, name: 'Черепаха (FR Turtle)', price: 199, stock: 3, rarities: ['F', 'R'] },
  { id: 4, name: 'Зелье Fly (Fly Potion)', price: 89, stock: 4, rarities: ['F'] },
  { id: 5, name: 'Клубничный дракон (FR SSBD)', price: 129, stock: 2, rarities: ['F', 'R'] },
  { id: 6, name: 'Ледяной дракон (FR Frost Fury)', price: 229, stock: 2, rarities: ['F', 'R'] },
];
