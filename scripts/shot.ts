import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'msedge', headless: true });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.goto('http://127.0.0.1:5173/?save=_test.srm&tab=party');
await p.waitForTimeout(1500);
console.log(await p.evaluate(() => {
  const b = document.querySelector('.top-actions')!.getBoundingClientRect();
  const c = document.querySelector('.mon-card')!.getBoundingClientRect();
  return { actions: [b.x, b.width], card: [c.x, c.width], vw: innerWidth };
}));
await p.screenshot({ path: '/tmp/pw_mobile.png' });
await b.close();
