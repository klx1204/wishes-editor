import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'msedge', headless: true });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:5173/?save=_test.srm&tab=party');
await p.waitForTimeout(1500);
const info = await p.evaluate(() => {
  const de = document.documentElement;
  const wide = [...document.querySelectorAll('*')].map((e) => ({
    c: (e as HTMLElement).className?.toString?.() ?? e.tagName,
    sw: e.scrollWidth, cw: e.clientWidth, w: (e as HTMLElement).getBoundingClientRect().width,
  })).filter((x) => x.w > de.clientWidth + 1 || x.sw > x.cw + 2).slice(0, 15);
  return { sw: de.scrollWidth, cw: de.clientWidth, wide };
});
console.log(JSON.stringify(info, null, 2));
await b.close();
