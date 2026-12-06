// Shared look + feel constants. Tune the game's appearance here.
export const PALETTE = {
  ink: 0x1d2433,
  cream: 0xfff1d6,
  wood: 0xa8714a,
  woodDark: 0x6e4630,
  stone: 0xb9b2a6,
  stoneDark: 0x7d7a78,
  grass: 0x6fae5a,
  leaf: 0x4f9a56,
  water: 0x59b8d9,
  metal: 0x9aa6b2,
  glass: 0xbfe6ff,
  white: 0xf7f4ee,
  black: 0x23232b,
  red: 0xe5645a,
  orange: 0xf29a4a,
  amber: 0xffc75a,
  green: 0x59c58a,
  teal: 0x45c3c0,
  blue: 0x5b8def,
  purple: 0x9d7be0,
  pink: 0xf28bb0,
};

// Accent colour per Idiot Index vehicle class (matches the 2D game).
export const QUAD_COLOR = {
  arb: 0x3fc7c7,
  easy: 0x58cf7f,
  expert: 0xf0b543,
  moat: 0xa981e6,
  labor: 0xe8665a,
};

export const QUALITY = {
  maxPixelRatio: 1.75,
  shadowSize: 2048,
  bloom: true,
};

export const hex = (n) => "#" + n.toString(16).padStart(6, "0");
