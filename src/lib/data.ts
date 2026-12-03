import speciesJson from '../data/species.json';
import movesJson from '../data/moves.json';
import itemsJson from '../data/items.json';
import abilitiesJson from '../data/abilities.json';
import charmapJson from '../data/charmap.json';

export interface Species {
  id: string;
  value: number;
  dex: number;
  name: string;
  zh: string;
  types: string[];
  stats: number[];
  abilities: string[];
  gender: string;
  growth: string;
  lv: [number, string][];
  tm: string[];
  hm: string[];
  tutor: string[];
  egg: string[];
  evos: [string, string, string][];
}
export interface Move {
  id: string; value: number; name: string; zh: string; power: number; acc: number; pp: number;
  type: string; cat: string; desc?: string; descZh?: string;
}
export interface Item { id: string; value: number; name: string; zh: string; pocket: string; move?: string; ability?: string }
export interface Ability { id: string; value: number; name: string; zh: string; desc?: string; descZh?: string }

export const SPECIES = (speciesJson as unknown as Species[]).slice().sort((a, b) =>
  (a.dex || 9999) - (b.dex || 9999) || a.id.length - b.id.length || a.id.localeCompare(b.id));
export const MOVES = movesJson as unknown as Move[];
export const ITEMS = itemsJson as unknown as Item[];
export const ABILITIES = abilitiesJson as unknown as Ability[];
export const CHARMAP = charmapJson as unknown as Record<string, string>;

const FORM_LABELS: [RegExp, string][] = [
  [/_GMAX$/, '超极巨'], [/_MEGA_X$/, 'Mega X'], [/_MEGA_Y$/, 'Mega Y'], [/_MEGA$/, 'Mega'],
  [/_ALOLA$/, '阿罗拉'], [/_GALAR$/, '伽勒尔'], [/_HISUI$/, '洗翠'], [/_PALDEA$/, '帕底亚'],
  [/_TOTEM$/, '霸主'], [/_ORIGIN$/, '起源'], [/_THERIAN$/, '灵兽'], [/_BLACK$/, '黑'], [/_WHITE$/, '白'],
];
export function formLabel(sp: Species): string {
  for (const [re, label] of FORM_LABELS) if (re.test(sp.id)) return label;
  return '';
}
export function speciesLabel(sp: Species, chinese: boolean): string {
  const base = chinese && sp.zh ? sp.zh : sp.name;
  const form = formLabel(sp);
  return form ? `${base}（${form}）` : base;
}

export const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
export const SPECIES_BY_VALUE = new Map(SPECIES.map((s) => [s.value, s]));
export const MOVE_BY_ID = new Map(MOVES.map((m) => [m.id, m]));
export const MOVE_BY_VALUE = new Map(MOVES.map((m) => [m.value, m]));
export const ITEM_BY_ID = new Map(ITEMS.map((it) => [it.id, it]));
export const ITEM_BY_VALUE = new Map(ITEMS.map((it) => [it.value, it]));
export const ABILITY_BY_ID = new Map(ABILITIES.map((a) => [a.id, a]));
export const ABILITY_BY_VALUE = new Map(ABILITIES.map((a) => [a.value, a]));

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
    if (code) out.push(parseInt(code.slice(0, 2), 16), parseInt(code.slice(2, 4), 16));
    else if (ASCII[ch] !== undefined) out.push(ASCII[ch]);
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

export const CAT_ZH: Record<string, string> = {
  PHYSICAL: '物理', SPECIAL: '特殊', STATUS: '变化',
};

export const TYPE_COLOR: Record<string, string> = {
  NORMAL: '#9fa19f', FIGHTING: '#ff8000', FLYING: '#81b9ef', POISON: '#9141cb',
  GROUND: '#915121', ROCK: '#afa981', BUG: '#91a119', GHOST: '#704170',
  STEEL: '#60a1b8', FIRE: '#e62829', WATER: '#2980ef', GRASS: '#3fa129',
  ELECTRIC: '#fac000', PSYCHIC: '#ef4179', ICE: '#3dcef3', DRAGON: '#5060e1',
  DARK: '#624d4e', FAIRY: '#ef70ef', STELLAR: '#40b5a5', MYSTERY: '#68a090',
};

export const AM_BLACKLIST = new Set([
  'ABILITY_MULTITYPE', 'ABILITY_RKS_SYSTEM', 'ABILITY_STANCE_CHANGE',
  'ABILITY_BATTLE_BOND', 'ABILITY_POWER_CONSTRUCT', 'ABILITY_SCHOOLING',
  'ABILITY_SHIELDS_DOWN', 'ABILITY_DISGUISE', 'ABILITY_GULP_MISSILE',
  'ABILITY_ICE_FACE', 'ABILITY_HUNGER_SWITCH', 'ABILITY_ZEN_MODE',
  'ABILITY_FORECAST', 'ABILITY_FLOWER_GIFT', 'ABILITY_ZERO_TO_HERO',
  'ABILITY_COMMANDER', 'ABILITY_AS_ONE_ICE_RIDER', 'ABILITY_AS_ONE_SHADOW_RIDER',
  'ABILITY_ILLUSION', 'ABILITY_IMPOSTER', 'ABILITY_COMATOSE',
]);

export function itemDisplayName(it: Item): string {
  if (it.ability) {
    const a = ABILITY_BY_ID.get(it.ability);
    return `AM ${a?.zh || a?.name || it.name.replace(/^AM\s*/, '')}`;
  }
  return it.zh || it.name;
}

export function itemDescription(it: Item): string {
  if (it.ability) return ABILITY_BY_ID.get(it.ability)?.descZh || '';
  if (it.move) return MOVE_BY_ID.get(it.move)?.descZh || '';
  return '';
}

export const POCKET_MAP: Record<string, string> = {
  items: 'POCKET_ITEMS',
  keyItems: 'POCKET_KEY_ITEMS',
  pokeBalls: 'POCKET_POKE_BALLS',
  tms: 'POCKET_TM_HM',
  berries: 'POCKET_BERRIES',
};

/** reverse evolution map, for collecting pre-evolution learnsets */
export const PREVO = new Map<string, Species[]>();
for (const s of SPECIES) {
  for (const [, , target] of s.evos) {
    if (!PREVO.has(target)) PREVO.set(target, []);
    PREVO.get(target)!.push(s);
  }
}

export type MoveSource = '升级' | 'TM' | 'HM' | '定点教学' | '蛋招';
export interface LegalMove { move: Move; source: MoveSource; level?: number }

export function legalMoves(speciesId: number): LegalMove[] {
  const sp = SPECIES_BY_VALUE.get(speciesId);
  if (!sp) return [];
  const out = new Map<number, LegalMove>();
  const add = (id: string, source: MoveSource, level?: number) => {
    const m = MOVE_BY_ID.get(id);
    if (m && !out.has(m.value)) out.set(m.value, { move: m, source, level });
  };
  const seen = new Set<string>();
  const collect = (s: Species) => {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    for (const [lv, id] of s.lv) add(id, '升级', lv);
    for (const p of PREVO.get(s.id) ?? []) collect(p);
  };
  collect(sp);
  for (const id of sp.tm) add(id, 'TM');
  for (const id of sp.hm) add(id, 'HM');
  for (const id of sp.tutor) add(id, '定点教学');
  for (const id of sp.egg) add(id, '蛋招');
  const sourceOrder: Record<MoveSource, number> = { 升级: 0, TM: 1, HM: 2, 定点教学: 3, 蛋招: 4 };
  return [...out.values()].sort((a, b) =>
    sourceOrder[a.source] - sourceOrder[b.source] ||
    (a.level ?? 999) - (b.level ?? 999) ||
    (a.move.zh || a.move.name).localeCompare(b.move.zh || b.move.name, 'zh'));
}

export function searchSpecies(q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return SPECIES;
  return SPECIES.filter((sp) =>
    sp.name.toLowerCase().includes(s) ||
    (sp.zh && sp.zh.includes(s)) ||
    sp.id.toLowerCase().includes(s.replace(/\s+/g, '_'))
  );
}
