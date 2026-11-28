// Every number LOADSTONE tunes with: the island's size, the player's body, how fast the gloam
// climbs, what each score event pays. Tiles are the unit of length, seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 26;

/** The world in tiles: the sky, the floating island's surface, and the ragged rootrock floor. */
export const WORLD = { width: 88, height: 68, surface: 34, floor: 52 };

/** The keelwright's body and how far the lantern reaches. */
export const PLAYER = {
  width: 0.82,
  height: 1.78,
  speed: 7.4,
  jump: 13.6,
  gravity: 40,
  maxFall: 30,
  reach: 5.4,
  hearts: 3,
  hurtCooldown: 1.2,
};

/** The gloam: a tide of hungry dark climbing out of the void, one tile every nine seconds. */
export const GLOAM = { startY: 50, riseEvery: 18, blocksPerRise: 1 };

/** Where the sky anchor stands on the island (the deposit point). */
export const ANCHOR = { x: 13, y: 34, halfWidth: 2.2, height: 3.4 };

/** What each event pays. */
export const SCORE = {
  placed: 25,
  amber: 75,
  keelstone: 200,
  keelStep: 150,
  height: 20,
  collapse: 30,
  girdersPerDelivery: 4,
};

/** Blocks the keelwright starts with, by block id: enough for one honest attempt at the first keelstone. */
export const START_KIT = { slate: 14, timber: 6, girder: 1 };

export const BEST_KEY = 'loadstone.best';
export const TITLE = 'LOADSTONE';
export const TAGLINE = '5 keelstones · 8 block kinds · 3 ways to lose';
