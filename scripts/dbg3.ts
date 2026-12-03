import { SaveFile, u16, u32 } from '../src/lib/save';
import { BoxMon } from '../src/lib/pokemon';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
const m=new BoxMon(save.partyMon(1));
const keys = {
  zero: 0, cs1c: u16(m.data,0x1c), cs1e: u16(m.data,0x1e),
  pid: m.pid & 0xffff, otid: m.otId & 0xffff, xor: (m.pid ^ m.otId) & 0xffff,
  xorhi: ((m.pid ^ m.otId) >>> 16) & 0xffff,
};
for (const [name,k] of Object.entries(keys)) {
  const out:number[]=[];
  for(let b=0;b<4;b++){
    const lo = (u16(m.data,32+b*12) ^ k) & 0x7ff;
    out.push(lo);
  }
  console.log(name,k.toString(16),out);
}
