import { SaveFile, u32, u16 } from '../src/lib/save';
const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
const key=save.encryptionKey;
console.log('key',key.toString(16),'moneyraw',u32(save.sb1,0x490).toString(16),'xor',(u32(save.sb1,0x490)^key>>>0).toString(16));
console.log('keys around', Array.from({length:8},(_,i)=>u32(save.sb2,0xa0+i*4).toString(16)));
console.log('sb2 first 32',Buffer.from(save.sb2.subarray(0,32)).toString('hex'));
