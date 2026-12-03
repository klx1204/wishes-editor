import speciesJson from '../data/species.json';
import movesJson from '../data/moves.json';
import itemsJson from '../data/items.json';
import abilitiesJson from '../data/abilities.json';
import charmapJson from '../data/charmap.json';

export interface Species {
  id: string;
  value: number;
  dex: string;
  name: string;
  zh: string;
  types: string[];
  stats: number[];
  abilities: string[];
  gender: string;
  growth: string;
  lv: [number, string][];
  tm: string[];
  evos: [string, string, string][];
}
export interface Move {
  id: string;
  value: number; name: string; zh: string; power: number; acc: number; pp: number; type: string; cat: string;
}
export interface Item { id: string;
  value: number; name: string; zh: string }
export interface Ability { id: string;
  value: number; name: string; zh: string }

export const SPECIES = speciesJson as unknown as Species[];
export const MOVES = movesJson as unknown as Move[];
export const ITEMS = itemsJson as unknown as Item[];
export const ABILITIES = abilitiesJson as unknown as Ability[];
export const CHARMAP = charmapJson as unknown as Record<string, string>;

export const SPECIES_BY_ID = new Map(SPECIES.map((s, i) => [s.id, { ...s, index: i }]));
export const SPECIES_BY_VALUE = new Map(SPECIES.map((s) => [s.value, s]));
export const MOVE_BY_ID = new Map(MOVES.map((m, i) => [m.id, { ...m, index: i }]));
export const MOVE_BY_VALUE = new Map(MOVES.map((m) => [m.value, m]));
export const ITEM_BY_ID = new Map(ITEMS.map((it, i) => [it.id, { ...it, index: i }]));
export const ITEM_BY_VALUE = new Map(ITEMS.map((it) => [it.value, it]));
export const ABILITY_BY_ID = new Map(ABILITIES.map((a, i) => [a.id, { ...a, index: i }]));
export const ABILITY_BY_VALUE = new Map(ABILITIES.map((a) => [a.value, a]));

// numeric ids used in the save are array indices inside the game's tables
export const speciesByValue = (n: number) => SPECIES_BY_VALUE.get(n);
export const moveByValue = (n: number) => MOVE_BY_VALUE.get(n);
export const itemByValue = (n: number) => ITEM_BY_VALUE.get(n);
export const abilityByValue = (n: number) => ABILITY_BY_VALUE.get(n);

export const CODE_TO_CHAR = new Map<string, string>();
for (const [ch, code] of Object.entries(CHARMAP)) CODE_TO_CHAR.set(code, ch);

const ASCII: Record<string, number> = {
  ' ': 0x00, '0': 0xa1, '1': 0xa2, '2': 0xa3, '3': 0xa4, '4': 0xa5,
  '5': 0xa6, '6': 0xa7, '7': 0xa8, '8': 0xa9, '9': 0xaa,
};
for (let i = 0; i < 26; i++) {
  ASCII[String.fromCharCode(65 + i)] = 0xbb + i;
  ASCII[String.fromCharCode(97 + i)] = 0xd5 + i;
}
const CODE_TO_ASCII = new Map<number, string>(Object.entries(ASCII).map(([k, v]) => [v, k]));

export function decodeText(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    if (bytes[i] === 0xff || bytes[i] === 0x00) break;
    const two = ((bytes[i] << 8) | (bytes[i + 1] ?? 0xff)).toString(16).toUpperCase().padStart(4, '0');
    if (CODE_TO_CHAR.has(two)) {
      out += CODE_TO_CHAR.get(two);
      i += 2;
      continue;
    }
    if (CODE_TO_ASCII.has(bytes[i])) {
      out += CODE_TO_ASCII.get(bytes[i]);
      i += 1;
      continue;
    }
    i += 1;
  }
  return out;
}

export function encodeText(text: string, bytes = 10): Uint8Array {
  const out: number[] = [];
  for (const ch of text) {
    if (out.length >= bytes) break;
    const code = CHARMAP[ch];
    if (code) {
      out.push(parseInt(code.slice(0, 2), 16), parseInt(code.slice(2, 4), 16));
    } else if (ASCII[ch] !== undefined) {
      out.push(ASCII[ch]);
    }
  }
  const buf = new Uint8Array(bytes);
  buf.fill(0xff);
  buf.set(out.slice(0, bytes));
  if (out.length < bytes) buf[out.length] = 0xff;
  return buf;
}

export const TYPE_ZH: Record<string, string> = {
  NORMAL: '一般', FIGHTING: '格斗', FLYING: '飞行', POISON: '毒', GROUND: '地面',
  ROCK: '岩石', BUG: '虫', GHOST: '幽灵', STEEL: '钢', MYSTERY: '???',
  FIRE: '火', WATER: '水', GRASS: '草', ELECTRIC: '电', PSYCHIC: '超能力',
  ICE: '冰', DRAGON: '龙', DARK: '恶', FAIRY: '妖精', STELLAR: '星晶',
};

export const TYPE_COLOR: Record<string, string> = {
  NORMAL: '#9fa19f', FIGHTING: '#ff8000', FLYING: '#81b9ef', POISON: '#9141cb',
  GROUND: '#915121', ROCK: '#afa981', BUG: '#91a119', GHOST: '#704170',
  STEEL: '#60a1b8', FIRE: '#e62829', WATER: '#2980ef', GRASS: '#3fa129',
  ELECTRIC: '#fac000', PSYCHIC: '#ef4179', ICE: '#3dcef3', DRAGON: '#5060e1',
  DARK: '#624d4e', FAIRY: '#ef70ef', STELLAR: '#40b5a5', MYSTERY: '#68a090',
};

export function searchSpecies(q: string, lang: 'zh' | 'en' = 'zh') {
  const s = q.trim().toLowerCase();
  if (!s) return SPECIES;
  return SPECIES.filter((sp) =>
    sp.name.toLowerCase().includes(s) ||
    (sp.zh && sp.zh.includes(s)) ||
    sp.id.toLowerCase().includes(s.replace(/\s+/g, '_'))
  );
}
