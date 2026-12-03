import { SaveFile, u16 } from '../src/lib/save';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
for (const off of [0x1378,0x139c]) {
  console.log('vars@'+off.toString(16), Array.from({length:80},(_,i)=>u16(save.sb1,off+i*2)).map((v,i)=>v?`${i}:${v}`:'').filter(Boolean).join(' '));
}
const intro=0x4092&0xff;
console.log('intro idx',intro,'v1378',u16(save.sb1,0x1378+intro*2),'v139c',u16(save.sb1,0x139c+intro*2));
