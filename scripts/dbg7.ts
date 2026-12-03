import { SaveFile, u16 } from '../src/lib/save';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
let nz:[number,number][]=[];
for(let o=0x1200;o<0x1600;o+=2){const v=u16(save.sb1,o); if(v) nz.push([o,v]);}
console.log('nonzero u16 0x1200-0x1600:',nz.slice(0,60));
console.log('count',nz.length);
