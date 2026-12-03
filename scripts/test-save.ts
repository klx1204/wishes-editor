import { SaveFile } from '../src/lib/save';
import { BoxMon, speciesName } from '../src/lib/pokemon';
import { decodeText } from '../src/lib/data';

const path = '/Users/klx1204/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Wishes of Tomorrow - The Mega Dimension v1.3.2.srm';
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const save = new SaveFile(raw);
console.log('counter', save.counter, 'tid', save.trainerId.toString(16), 'money', save.money, 'coins', save.coins);
console.log('name', decodeText(save.playerNameBytes), save.playerNameBytes);
console.log('party', save.partyCount);
for (let i = 0; i < save.partyCount; i++) {
  const m = new BoxMon(save.partyMon(i));
  console.log(i, 'species', m.species, speciesName(m.species, true), 'lv', m.partyLevel,
    'nick', m.nickname, 'ivs', m.ivs, 'evs', m.evs, 'moves', m.moves.map((x) => x), 'shiny', m.shiny,
    'abilityNum', m.abilityNum, 'ball', m.ball);
}
const out = save.export();
const save2 = new SaveFile(out);
console.log('reparse counter', save2.counter, 'money', save2.money, 'party', save2.partyCount);
