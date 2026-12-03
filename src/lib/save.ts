/** Wishes of Tomorrow (pokeemerald-expansion 1.15) GBA save reader/writer. */

export const SECTOR_SIZE = 4096;
export const SECTOR_DATA = 3968;
export const SIGNATURE = 0x08012025;
export const NUM_SECTORS = 32;

export const SB2_SIZE = 0xf44;
export const SB1_SIZE = 0x3d7c;
export const STORAGE_SIZE = 0x8560;

export const O_PARTY_COUNT = 0x234;
export const O_PARTY = 0x238;
export const O_MONEY = 0x490;
export const O_COINS = 0x494;
export const O_PC_ITEMS = 0x498;
export const O_BAG = 0x560;
export const O_FLAGS = 0x1248;
export const O_VARS = 0x1378;

export const PARTY_SIZE = 6;
export const POKEMON_SIZE = 100;
export const BOX_MON_SIZE = 80;
export const BOX_COUNT = 14;
export const BOX_SLOTS = 30;
export const BOXES_OFF = 4;
export const BOX_NAMES_OFF = 0x8344;

export const POCKETS = [
  { key: 'items', label: '道具', count: 30, pocket: 'POCKET_ITEMS', maxQty: 99, locked: false },
  { key: 'keyItems', label: '重要物品', count: 30, pocket: 'POCKET_KEY_ITEMS', maxQty: 1, locked: true },
  { key: 'pokeBalls', label: '精灵球', count: 16, pocket: 'POCKET_POKE_BALLS', maxQty: 99, locked: false },
  { key: 'tms', label: '招式学习器', count: 64, pocket: 'POCKET_TM_HM', maxQty: 99, locked: false },
  { key: 'berries', label: '树果', count: 46, pocket: 'POCKET_BERRIES', maxQty: 99, locked: false },
] as const;

export const u16 = (d: Uint8Array, o: number) => d[o] | (d[o + 1] << 8);
export const u32 = (d: Uint8Array, o: number) =>
  (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
export const w16 = (d: Uint8Array, o: number, v: number) => {
  d[o] = v & 0xff;
  d[o + 1] = (v >>> 8) & 0xff;
};
export const w32 = (d: Uint8Array, o: number, v: number) => {
  d[o] = v & 0xff;
  d[o + 1] = (v >>> 8) & 0xff;
  d[o + 2] = (v >>> 16) & 0xff;
  d[o + 3] = (v >>> 24) & 0xff;
};

function checksum(data: Uint8Array, size: number) {
  let sum = 0;
  for (let i = 0; i < size; i += 4) sum = (sum + u32(data, i)) >>> 0;
  return ((sum >>> 16) + sum) & 0xffff;
}

export interface SectorInfo {
  index: number;
  id: number;
  checksum: number;
  signature: number;
  counter: number;
}

export function sectorSize(id: number) {
  if (id === 0) return SB2_SIZE;
  if (id >= 1 && id <= 3) return SECTOR_DATA;
  if (id === 4) return SB1_SIZE - 3 * SECTOR_DATA;
  if (id >= 5 && id <= 12) return SECTOR_DATA;
  return STORAGE_SIZE - 8 * SECTOR_DATA;
}

export class SaveFile {
  raw: Uint8Array;
  sb2: Uint8Array;
  sb1: Uint8Array;
  storage: Uint8Array;
  sectors: SectorInfo[];
  latest: number[]; // physical sector indexes of the chosen slot, by sector id
  counter: number;

  constructor(raw: Uint8Array) {
    if (raw.length !== 0x20000 && raw.length !== 0x20010) {
      throw new Error(`存档大小应为 128 KiB，当前 ${raw.length} 字节`);
    }
    this.raw = raw.slice(0, 0x20000);
    this.sectors = [];
    for (let i = 0; i < NUM_SECTORS; i++) {
      const o = i * SECTOR_SIZE;
      this.sectors.push({
        index: i,
        id: u16(this.raw, o + 4084),
        checksum: u16(this.raw, o + 4086),
        signature: u32(this.raw, o + 4088),
        counter: u32(this.raw, o + 4092),
      });
    }
    // pick the slot (0..1) with the highest counter and a valid SaveBlock2 sector
    let bestSlot = -1;
    let bestCounter = -1;
    for (let slot = 0; slot < 2; slot++) {
      const ids = new Map<number, SectorInfo>();
      for (let j = 0; j < 14; j++) {
        const s = this.sectors[slot * 14 + j];
        if (s.signature === SIGNATURE) ids.set(s.id, s);
      }
      if (!ids.has(0)) continue;
      const c = ids.get(0)!.counter;
      if (c > bestCounter) {
        bestCounter = c;
        bestSlot = slot;
      }
    }
    if (bestSlot < 0) throw new Error('没有找到有效的存档槽');
    this.counter = bestCounter;
    this.latest = [];
    const ids = new Map<number, SectorInfo>();
    for (let j = 0; j < 14; j++) {
      const s = this.sectors[bestSlot * 14 + j];
      if (s.signature === SIGNATURE) ids.set(s.id, s);
    }
    this.sb2 = new Uint8Array(SB2_SIZE);
    this.sb1 = new Uint8Array(SB1_SIZE);
    this.storage = new Uint8Array(STORAGE_SIZE);
    for (let id = 0; id < 14; id++) {
      const s = ids.get(id);
      if (!s) continue;
      this.latest[id] = s.index;
      const chunk = this.raw.subarray(s.index * SECTOR_SIZE, s.index * SECTOR_SIZE + SECTOR_DATA);
      if (id === 0) this.sb2.set(chunk.subarray(0, SB2_SIZE));
      else if (id <= 4) this.sb1.set(chunk.subarray(0, Math.min(SECTOR_DATA, SB1_SIZE - (id - 1) * SECTOR_DATA)), (id - 1) * SECTOR_DATA);
      else this.storage.set(chunk.subarray(0, Math.min(SECTOR_DATA, STORAGE_SIZE - (id - 5) * SECTOR_DATA)), (id - 5) * SECTOR_DATA);
    }
  }

  get encryptionKey() {
    return u32(this.sb2, 0xac);
  }
  get trainerId() {
    return u32(this.sb2, 0x0a);
  }
  get playTime() {
    return { h: u16(this.sb2, 0x0e), m: this.sb2[0x10], s: this.sb2[0x11] };
  }
  get money() {
    return (u32(this.sb1, O_MONEY) ^ this.encryptionKey) >>> 0;
  }
  set money(v: number) {
    w32(this.sb1, O_MONEY, (v ^ this.encryptionKey) >>> 0);
  }
  get coins() {
    return (u16(this.sb1, O_COINS) ^ (this.encryptionKey & 0xffff)) & 0xffff;
  }
  set coins(v: number) {
    w16(this.sb1, O_COINS, (v ^ (this.encryptionKey & 0xffff)) & 0xffff);
  }
  get partyCount() {
    return Math.min(this.sb1[O_PARTY_COUNT], PARTY_SIZE);
  }
  set partyCount(v: number) {
    this.sb1[O_PARTY_COUNT] = v;
  }
  get playerNameBytes() {
    return this.sb2.subarray(0, 8);
  }
  get gender() {
    return this.sb2[8];
  }
  set gender(v: number) {
    this.sb2[8] = v & 1;
  }

  partyMon(i: number) {
    return this.sb1.subarray(O_PARTY + i * POKEMON_SIZE, O_PARTY + (i + 1) * POKEMON_SIZE);
  }
  boxMon(box: number, slot: number) {
    const o = BOXES_OFF + (box * BOX_SLOTS + slot) * BOX_MON_SIZE;
    return this.storage.subarray(o, o + BOX_MON_SIZE);
  }
  boxNameBytes(box: number) {
    const o = BOX_NAMES_OFF + box * 9;
    return this.storage.subarray(o, o + 9);
  }

  bagQty(offset: number) {
    return (u16(this.sb1, offset) ^ (this.encryptionKey & 0xffff)) & 0xffff;
  }
  setBagQty(offset: number, v: number) {
    w16(this.sb1, offset, (v ^ (this.encryptionKey & 0xffff)) & 0xffff);
  }
  getVar(id: number) {
    return u16(this.sb1, O_VARS + (id & 0xff) * 2);
  }
  setVar(id: number, v: number) {
    w16(this.sb1, O_VARS + (id & 0xff) * 2, v);
  }
  getFlag(id: number) {
    return (this.sb1[O_FLAGS + (id >> 3)] >> (id & 7)) & 1;
  }
  setFlag(id: number, on: boolean) {
    const o = O_FLAGS + (id >> 3);
    if (on) this.sb1[o] |= 1 << (id & 7);
    else this.sb1[o] &= ~(1 << (id & 7));
  }

  export(): Uint8Array {
    const out = this.raw.slice();
    // the engine picks the physical slot with counter % 2; keep the parity so it reads the slot we edited
    const newCounter = this.counter;
    for (let id = 0; id < 14; id++) {
      const idx = this.latest[id];
      if (idx === undefined) continue;
      const o = idx * SECTOR_SIZE;
      const size = sectorSize(id);
      let chunk: Uint8Array;
      if (id === 0) chunk = this.sb2.subarray(0, size);
      else if (id <= 4) {
        const off = (id - 1) * SECTOR_DATA;
        chunk = this.sb1.subarray(off, off + size);
      } else {
        const off = (id - 5) * SECTOR_DATA;
        chunk = this.storage.subarray(off, off + size);
      }
      out.set(chunk, o);
      w16(out, o + 4086, checksum(out.subarray(o, o + size), size));
      w32(out, o + 4088, SIGNATURE);
      w32(out, o + 4092, newCounter);
    }
    return out;
  }
}
