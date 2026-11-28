// The seven block kinds of LOADSTONE, each with the number the twist turns on: how much it weighs
// (mass) and how much stacked weight it can carry (capacity). Girder is the only light, strong kind,
// and the sky anchor forges more of it each time a keelstone is delivered.

export const AIR = 0;
export const LOAM = 1;
export const SLATE = 2;
export const BRAMBLE = 3;
export const TIMBER = 4;
export const GIRDER = 5;
export const KEEL = 6;
export const AMBER = 7;
export const ROOT = 8;

/**
 * id, name, whether it is solid, its mass, its bearing capacity at one tile wide, how long it takes to
 * break, what it drops, its glow colour, and its three texture tones (dark, mid, light).
 * Rootrock is the island's anchor: unbreakable, weightless, and the ground the load solver starts from.
 */
export const BLOCKS = [
  { id: AIR, name: 'Air', solid: false, mass: 0, capacity: 0, hardness: 0, drop: null, glow: null, tones: [] },
  { id: LOAM, name: 'Loam', solid: true, mass: 3, capacity: 46, hardness: 0.45, drop: LOAM, glow: null, tones: ['#7b5a36', '#9a7448', '#b08c58'] },
  { id: SLATE, name: 'Slate', solid: true, mass: 3, capacity: 72, hardness: 0.75, drop: SLATE, glow: null, tones: ['#4a5666', '#5d6b7d', '#7b8a9c'] },
  { id: BRAMBLE, name: 'Bramble', solid: true, mass: 1, capacity: 18, hardness: 0.3, drop: BRAMBLE, glow: null, tones: ['#33582f', '#487a3d', '#6a9e55'] },
  { id: TIMBER, name: 'Timber', solid: true, mass: 1, capacity: 36, hardness: 0.4, drop: TIMBER, glow: null, tones: ['#7d5429', '#a4713c', '#c99656'] },
  { id: GIRDER, name: 'Girder', solid: true, mass: 2, capacity: 175, hardness: 1.0, drop: GIRDER, glow: null, tones: ['#7f8c98', '#aab6c2', '#dbe6ee'] },
  { id: KEEL, name: 'Keelstone', solid: true, mass: 2, capacity: Infinity, hardness: 0.9, drop: KEEL, glow: '#5ef0e2', floating: true, tones: ['#186a74', '#2aa6a2', '#7ff2e2'] },
  { id: AMBER, name: 'Amber', solid: true, mass: 2, capacity: 60, hardness: 0.6, drop: AMBER, glow: '#ffab5e', tones: ['#7d3f19', '#b96e28', '#ffc077'] },
  { id: ROOT, name: 'Rootrock', solid: true, mass: 0, capacity: Infinity, hardness: Infinity, drop: null, glow: null, floating: true, tones: ['#241f38', '#342c4e', '#473c69'], unbreakable: true },
];

/** The block with this id (never undefined for a cell value). */
export function blockOf(id) {
  return BLOCKS[id] ?? BLOCKS[AIR];
}

/** Whether a cell value is solid ground. */
export function isSolidId(id) {
  return id !== AIR && blockOf(id).solid;
}

/** The three kinds the keelwright can place, in hotbar order. */
export const HOTBAR = [SLATE, TIMBER, GIRDER];

/** The inventory key each placeable kind is counted under. */
export const KIND_KEY = { [SLATE]: 'slate', [TIMBER]: 'timber', [GIRDER]: 'girder' };

/** What mining a kind puts in the pack: keelstone and amber are carried as their own counters. */
export const DROP_KEY = { [LOAM]: 'loam', [SLATE]: 'slate', [BRAMBLE]: 'bramble', [TIMBER]: 'timber', [GIRDER]: 'girder' };
