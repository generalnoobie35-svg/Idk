export type Mode = 'last' | 'heist';
export type WeaponKind = 'AKM' | 'M4A1' | 'MP5' | 'Glock 17' | 'Remington 870' | 'Bandages';
export type InventoryItem = { kind: WeaponKind; ammo: number; reserve: number; count?: number };
export type GameSnapshot = {
  hp: number; crowns: number; alive: number; ammo: number; reserve: number;
  active: number; inventory: InventoryItem[]; melee: string; objective: number;
  message: string; mode: Mode; paused: boolean; vehicle: boolean;
};
