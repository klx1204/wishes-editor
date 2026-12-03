import { SaveFile, u16, u32 } from '../src/lib/save';
import { BoxMon } from '../src/lib/pokemon';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
for (let i=0;i<save.partyCount;i++){
  const m=new BoxMon(save.partyMon(i));
  console.log('MON',i,'checksum',m.checksum,'secure raw',Buffer.from(m.data.subarray(32,80)).toString('hex'));
  const order=m.pid%24;
  console.log('order',order);
  for(let b=0;b<4;b++){
    const s=m.data.subarray(32+b*12,32+b*12+12);
    console.log(' raw block',b,'low11',u16(s,0)&0x7ff,'u16@2',u16(s,2),'hex',Buffer.from(s).toString('hex'));
  }
}
