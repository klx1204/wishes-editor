import { chromium } from 'playwright';
import { SaveFile } from '../src/lib/save';
import { BoxMon } from '../src/lib/pokemon';

const b = await chromium.launch({ channel: 'msedge', headless: true });
const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
p.on('console', (m) => { if (m.type() === 'error') console.log('PAGE ERROR:', m.text()); });
await p.goto('http://127.0.0.1:5173/?save=_test.srm&tab=party');
await p.waitForTimeout(800);
await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
await p.locator('.mon-card').first().click({ force: true });
await p.getByRole('button', { name: '完成' }).waitFor();
const level = p.locator('label.field', { hasText: '等级' }).locator('input');
console.log('before', await level.inputValue());
await level.fill('20');
await p.getByRole('button', { name: '完成' }).click({ force: true });
await p.waitForTimeout(300);
const [dl] = await Promise.all([
  p.waitForEvent('download'),
  p.getByRole('button', { name: /导出/ }).click(),
]);
const path = '/tmp/edited.srm';
await dl.saveAs(path);
const raw = new Uint8Array(await Bun.file(path).arrayBuffer());
const s = new SaveFile(raw);
console.log('exported size', raw.length, 'counter', s.counter, 'party', s.partyCount, 'level', new BoxMon(s.partyMon(0)).partyLevel);
await b.close();
