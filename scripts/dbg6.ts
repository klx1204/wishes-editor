import { SaveFile, u16 } from '../src/lib/save';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
for (const off of [0x1248,0x1270]) {
  const id=0x860; const b=save.sb1[off+(id>>3)];
  console.log('flags off',off.toString(16),'byte',b.toString(16),'bit',(b>>(id&7))&1);
}
for (const off of [0x1378,0x139c]) {
  console.log('vars off',off.toString(16),'birch',u16(save.sb1,off+(0x4084&0xff)*2),'intro',u16(save.sb1,off+(0x4092&0xff)*2));
}
