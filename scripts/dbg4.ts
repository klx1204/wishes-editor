import { SaveFile, u16 } from '../src/lib/save';
import { BoxMon } from '../src/lib/pokemon';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
for (const i of [0,1]) {
  const m=new BoxMon(save.partyMon(i));
  const k=(m.pid ^ m.otId) & 0xffff;
  const lo=[];
  for(let b=0;b<4;b++) lo.push(((u16(m.data,32+b*12)^k)&0x7ff));
  console.log(i,'pid%24',m.pid%24,'blocks',lo,'nick',m.nickname);
}
