import { SaveFile, u16, u32 } from '../src/lib/save';
import { BoxMon } from '../src/lib/pokemon';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
for (let i=0;i<save.partyCount;i++){
  const m=new BoxMon(save.partyMon(i));
  const plain=m.decrypt();
  console.log('MON',i,'pid',m.pid.toString(16),'order',m.pid%24);
  for(let b=0;b<4;b++){
    const s=plain.subarray(b*12,b*12+12);
    console.log(' block',b,'low16',u16(s,0).toString(16),'low11',u16(s,0)&0x7ff,
      'b2',u16(s,2),'u32@4',u32(s,4).toString(16),'hex',Buffer.from(s).toString('hex'));
  }
}
