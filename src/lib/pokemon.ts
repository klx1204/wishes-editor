import { u16, u32, w16, w32, POKEMON_SIZE, BOX_MON_SIZE } from './save';
import { decodeText, encodeText, SPECIES, SPECIES_BY_VALUE, CHARMAP, CODE_TO_CHAR } from './data';

function growthOf(species: number) {
  return SPECIES_BY_VALUE.get(species)?.growth || 'GROWTH_MEDIUM_FAST';
}
export function expForLevel(growth: string, n: number): number {
  const n2 = n * n;
  const n3 = n2 * n;
  switch (growth) {
    case 'GROWTH_FAST': return Math.floor((4 * n3) / 5);
    case 'GROWTH_SLOW': return Math.floor((5 * n3) / 4);
    case 'GROWTH_MEDIUM_SLOW': return Math.floor((6 * n3) / 5 - 15 * n2 + 100 * n - 140);
    case 'GROWTH_ERRATIC':
      if (n <= 50) return Math.floor(((100 - n) * n3) / 50);
      if (n <= 68) return Math.floor(((150 - n) * n3) / 100);
      if (n <= 98) return Math.floor((((1911 - 10 * n) / 3) * n3) / 500);
      return Math.floor(((160 - n) * n3) / 100);
    case 'GROWTH_FLUCTUATING':
      if (n <= 15) return Math.floor((((n + 1) / 3 + 24) * n3) / 50);
      if (n <= 36) return Math.floor(((n + 14) * n3) / 50);
      return Math.floor((((n / 2) + 32) * n3) / 50);
    default: return n3;
  }
}
export function levelFromExp(growth: string, exp: number): number {
  let level = 1;
  while (level < 100 && expForLevel(growth, level + 1) <= exp) level++;
  return level;
}

export const SECURE_OFF = 32;
export const SBOX = 12;

const POS = [
  [0,0,0,0,0,0,1,1,2,3,2,3,1,1,2,3,2,3,1,1,2,3,2,3],
  [1,1,2,3,2,3,0,0,0,0,0,1,2,3,1,1,3,2,2,3,1,1,3,2],
  [2,3,1,1,3,2,2,3,1,1,3,2,0,0,0,0,0,0,3,2,3,2,1,1],
  [3,2,3,2,1,1,3,2,3,2,1,1,3,2,3,2,1,1,0,0,0,0,0,0],
];

export interface MonStats {
  hp: number; atk: number; def: number; spa: number; spd: number; spe: number;
}

const STAT_MAP = [0, 1, 2, 4, 5, 3];
const IV_SHIFTS = [0, 5, 10, 15, 20, 25];

const NATURE_MODS: ([number, number] | null)[] = [
  null, [1, 2], [1, 5], [1, 3], [1, 4],
  [2, 1], null, [2, 5], [2, 3], [2, 4],
  [5, 1], [5, 2], null, [5, 3], [5, 4],
  [3, 1], [3, 2], [3, 5], null, [3, 4],
  [4, 1], [4, 2], [4, 5], [4, 3], null,
];

export class BoxMon {
  data: Uint8Array;
  constructor(data: Uint8Array) {
    if (data.length !== BOX_MON_SIZE && data.length !== POKEMON_SIZE) {
      throw new Error(`bad mon size ${data.length}`);
    }
    this.data = data;
  }
  get isParty() { return this.data.length === POKEMON_SIZE; }
  get isEmpty() { return this.data.every((b) => b === 0); }
  get pid() { return u32(this.data, 0); }
  set pid(v: number) {
    const oldPid = u32(this.data, 0);
    const newPid = v >>> 0;
    if (oldPid === newPid) return;
    // PID controls both the encryption key and the substruct order, so decrypt with
    // the old PID, reorder into the new layout and re-encrypt with the new PID.
    const plain = this.decrypt();
    const subs = [0, 1, 2, 3].map((type) => {
      const pos = POS[type][oldPid % 24] * SBOX;
      return plain.slice(pos, pos + SBOX);
    });
    w32(this.data, 0, newPid);
    const next = new Uint8Array(48);
    for (let type = 0; type < 4; type++) next.set(subs[type], POS[type][newPid % 24] * SBOX);
    this.encrypt(next);
  }
  get otId() { return u32(this.data, 4); }
  set otId(v) { w32(this.data, 4, v); }
  get nicknameBytes() { return this.data.subarray(8, 18); }
  set nicknameBytes(v: Uint8Array) { this.data.fill(0xff, 8, 18); this.data.set(v.subarray(0, 10), 8); }
  get language() { return this.data[0x12] & 7; }
  get hiddenNature() { return this.data[0x12] >> 3; }
  get isEgg() { return !!(this.data[0x13] & 4); }
  get hasSpecies() { return !!(this.data[0x13] & 2); }
  get otNameBytes() { return this.data.subarray(0x14, 0x1b); }
  get markings() { return this.data[0x1b] & 0xf; }
  get checksum() { return u16(this.data, 0x1c); }

  private pos(type: number) { return POS[type][this.pid % 24]; }

  decrypt(): Uint8Array {
    const plain = new Uint8Array(48);
    for (let i = 0; i < 48; i += 4) w32(plain, i, (u32(this.data, SECURE_OFF + i) ^ this.pid ^ this.otId) >>> 0);
    return plain;
  }

  private encrypt(plain: Uint8Array) {
    // Gen 3 checksum is the sum of the *plaintext* u16 words.
    let sum = 0;
    for (let i = 0; i < 48; i += 2) sum = (sum + u16(plain, i)) & 0xffff;
    for (let i = 0; i < 48; i += 4) w32(this.data, SECURE_OFF + i, (u32(plain, i) ^ this.pid ^ this.otId) >>> 0);
    w16(this.data, 0x1c, sum);
  }

  /** return a copy of substruct `type` (0..3) */
  sub(type: number): Uint8Array {
    const plain = this.decrypt();
    const p = this.pos(type) * SBOX;
    return plain.subarray(p, p + SBOX);
  }

  edit(fn: (subs: Uint8Array[]) => void) {
    const plain = this.decrypt();
    const subs = [0, 1, 2, 3].map((t) => {
      const p = this.pos(t) * SBOX;
      return plain.subarray(p, p + SBOX);
    });
    fn(subs);
    this.encrypt(plain);
  }

  get species() { return u16(this.sub(0), 0) & 0x7ff; }
  set species(v: number) { this.edit((s) => w16(s[0], 0, (u16(s[0], 0) & ~0x7ff) | (v & 0x7ff))); }
  get teraType() { return (u16(this.sub(0), 0) >> 11) & 0x1f; }
  get heldItem() { return u16(this.sub(0), 2) & 0x3ff; }
  set heldItem(v: number) { this.edit((s) => w16(s[0], 2, (u16(s[0], 2) & ~0x3ff) | (v & 0x3ff))); }
  get experience() { return u32(this.sub(0), 4) & 0x1fffff; }
  set experience(v: number) { this.edit((s) => w32(s[0], 4, (u32(s[0], 4) & ~0x1fffff) | (v & 0x1fffff))); }
  get ppBonuses() { return this.sub(0)[8]; }
  get friendship() { return this.sub(0)[9]; }
  set friendship(v: number) { this.edit((s) => { s[0][9] = v & 0xff; }); }
  get ball() { return u16(this.sub(0), 10) & 0x3f; }
  set ball(v: number) { this.edit((s) => w16(s[0], 10, (u16(s[0], 10) & ~0x3f) | (v & 0x3f))); }

  get moves(): number[] { const s = this.sub(1); return [0, 2, 4, 6].map((o) => u16(s, o) & 0x7ff); }
  setMove(i: number, v: number) { this.edit((s) => w16(s[1], i * 2, (u16(s[1], i * 2) & ~0x7ff) | (v & 0x7ff))); }
  get pp(): number[] { const s = this.sub(1); return [8, 9, 10, 11].map((o) => s[o] & 0x7f); }
  setPP(i: number, v: number) { this.edit((s) => { s[1][8 + i] = (s[1][8 + i] & 0x80) | (v & 0x7f); }); }

  // UI order: HP, Atk, Def, SpA, SpD, Spe
  // substruct order: HP, Atk, Def, Spe, SpA, SpD
  get evs(): number[] { const s = this.sub(2); return STAT_MAP.map((o) => s[o]); }
  setEV(i: number, v: number) { this.edit((s) => { s[2][STAT_MAP[i]] = v & 0xff; }); }
  get customAbility() { return u16(this.sub(2), 6); }
  set customAbility(v: number) { this.edit((s) => w16(s[2], 6, v)); }
  get paw(): number[] {
    const v = u32(this.sub(2), 8);
    return [0, 5, 10, 15, 20].map((sh) => {
      const x = (v >>> sh) & 0x1f;
      return x >= 16 ? x - 32 : x;
    });
  }

  get pokerus() { return this.sub(3)[0]; }
  get pokerusStrain() { return (this.sub(3)[0] >> 4) & 0xf; }
  get pokerusDays() { return this.sub(3)[0] & 0xf; }
  setPokerus(strain: number, days: number) {
    this.edit((s) => { s[3][0] = ((strain & 0xf) << 4) | (days & 0xf); });
  }
  get metLocation() { return this.sub(3)[1]; }
  get metLevel() { return u16(this.sub(3), 2) & 0x7f; }
  get metGame() { return (u16(this.sub(3), 2) >> 7) & 0xf; }
  get ivs(): number[] {
    const v = u32(this.sub(3), 4);
    return STAT_MAP.map((k) => (v >>> IV_SHIFTS[k]) & 0x1f);
  }
  setIV(i: number, val: number) {
    this.edit((s) => {
      const v = u32(s[3], 4);
      const sh = IV_SHIFTS[STAT_MAP[i]];
      w32(s[3], 4, (v & ~(0x1f << sh)) | ((val & 0x1f) << sh));
    });
  }
  get nature() { return this.pid % 25; }
  get naturalShiny() {
    const x = (this.pid ^ this.otId) >>> 0;
    return (((x & 0xffff) ^ (x >>> 16)) & 0xffff) < 8;
  }
  get shinyModifier() { return (u16(this.data, 0x1e) >> 14) & 1; }
  get shiny() { return this.naturalShiny !== !!this.shinyModifier; }
  set shiny(v: boolean) {
    const bit = this.naturalShiny !== v ? 1 : 0;
    const x = u16(this.data, 0x1e);
    w16(this.data, 0x1e, (x & ~(1 << 14)) | (bit << 14));
  }
  get abilityNum() {
    return (u32(this.sub(3), 8) >>> 29) & 3;
  }
  set abilityNum(v: number) {
    this.edit((s) => {
      const x = u32(s[3], 8);
      w32(s[3], 8, (x & ~(3 << 29)) | ((v & 3) << 29));
    });
  }

  get partyLevel() { return levelFromExp(growthOf(this.species), this.experience); }
  set partyLevel(v: number) {
    this.experience = expForLevel(growthOf(this.species), Math.max(1, Math.min(100, v)));
    if (this.isParty) this.data[0x54] = v & 0xff;
  }
  get partyHp() { return this.isParty ? u16(this.data, 0x56) : 0; }
  get partyMaxHp() { return this.isParty ? u16(this.data, 0x58) : 0; }
  get partyStats(): MonStats {
    if (!this.isParty) return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    return {
      hp: u16(this.data, 0x58), atk: u16(this.data, 0x5a), def: u16(this.data, 0x5c),
      spe: u16(this.data, 0x5e), spa: u16(this.data, 0x60), spd: u16(this.data, 0x62),
    };
  }
  get status() { return this.isParty ? u32(this.data, 0x50) : 0; }

  /** Recalculate party stats from species base, IVs, EVs, level and nature. */
  recalcStats() {
    if (!this.isParty) return;
    const sp = SPECIES_BY_VALUE.get(this.species);
    if (!sp) return;
    const level = this.partyLevel;
    const ivs = this.ivs;
    const evs = this.evs;
    const mod = NATURE_MODS[this.nature];
    const calc = (i: number) => {
      const core = Math.floor(((2 * sp.stats[i] + ivs[i] + Math.floor(evs[i] / 4)) * level) / 100);
      if (i === 0) return core + level + 10;
      let v = core + 5;
      if (mod) {
        if (mod[0] === i) v = Math.floor(v * 1.1);
        if (mod[1] === i) v = Math.floor(v * 0.9);
      }
      return v;
    };
    const hp = sp.id === 'SPECIES_SHEDINJA' ? 1 : calc(0);
    w16(this.data, 0x58, hp);
    w16(this.data, 0x56, hp);
    w16(this.data, 0x5a, calc(1));
    w16(this.data, 0x5c, calc(2));
    w16(this.data, 0x5e, calc(5));
    w16(this.data, 0x60, calc(3));
    w16(this.data, 0x62, calc(4));
  }

  get nickname() { return decodeText(this.nicknameBytes); }
  get otName() { return decodeText(this.otNameBytes); }
}

/** Whether a save's names look like the Chinese build (double byte hanzi). */
export function isChineseText(bytes: Uint8Array) {
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = ((bytes[i] << 8) | bytes[i + 1]).toString(16).toUpperCase().padStart(4, '0');
    if (CODE_TO_CHAR.has(code)) return true;
  }
  return false;
}

export function defaultNickname(speciesIndex: number, chinese: boolean) {
  const sp = SPECIES_BY_VALUE.get(speciesIndex);
  if (!sp) return '-----';
  return chinese && sp.zh ? sp.zh : sp.name;
}

export function encodeDefaultNickname(speciesIndex: number, chinese: boolean) {
  return encodeText(defaultNickname(speciesIndex, chinese), 10);
}

export function speciesName(index: number, chinese: boolean) {
  const sp = SPECIES_BY_VALUE.get(index);
  if (!sp) return `#${index}`;
  return chinese && sp.zh ? sp.zh : sp.name;
}
