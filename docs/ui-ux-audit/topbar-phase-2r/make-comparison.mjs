import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const root = 'docs/ui-ux-audit/topbar-phase-2r';
const reference = await readFile('C:/Users/LENOVO/Desktop/bb67bdbfe4de43c2701bfff33683d5cb.jpg');
const data = (bytes, type = 'png') => `data:image/${type};base64,${bytes.toString('base64')}`;
const browser = await chromium.launch({headless:true});
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({viewport:{width:1960,height:920}});
  let rows = '';
  for (const name of ['baseline','a','b','c']) {
    const image = await readFile(`${root}/screenshots/${theme}-${name}-closeup.png`);
    rows += `<div><h2>${name === 'baseline' ? 'Current baseline' : `Candidate ${name.toUpperCase()}`}</h2><img src="${data(image)}"><p>Enlarged crop · 1366 × 768 viewport</p></div>`;
  }
  await page.setContent(`<style>body{margin:0;padding:18px;display:flex;gap:20px;background:${theme === 'light' ? '#e7edf0' : '#14212b'};color:${theme === 'light' ? '#14212b' : '#f0f7fa'};font:18px Arial}h2{font-size:23px;margin:0 0 8px}aside{width:425px;flex:none}aside img{width:400px}main{width:1480px}main>div{height:204px}main img{width:1480px;height:103px}p{margin:6px 0}</style><aside><h2>Supplied reference</h2><img src="${data(reference,'jpeg')}"></aside><main>${rows}</main>`);
  await page.screenshot({path:`${root}/comparison-${theme}.png`});
  await page.close();
}
await browser.close();
