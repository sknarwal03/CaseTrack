import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { installLocalOnlyNetworkGuard, openCases } from './helpers.js';
import { mkdir, writeFile } from 'node:fs/promises';

const stage = process.env.QA2A_STAGE || 'after';
const dir = 'docs/ui-ux-audit/topbar-final-qa/qa-2a-evidence';
test('QA-2A topbar names and keyboard behavior', async ({ page }) => {
  test.setTimeout(180000);
  await mkdir(dir, { recursive: true });
  await installLocalOnlyNetworkGuard(page);
  await openCases(page);
  await page.goto('/CaseTrack/pages/dashboard.html');
  await expect(page.locator('.profile-trigger')).toBeVisible();
  const results = [];
  for (const theme of ['dark', 'light']) {
    await page.evaluate(value => localStorage.setItem('caseTrackTheme', value), theme);
    await page.reload();
    await expect(page.locator('.profile-trigger')).toBeVisible();
    for (const [width,height] of [[375,667],[768,1024],[1366,768],[1920,1080]]) {
      await page.setViewportSize({width,height});
      await page.locator('#appTopbar').screenshot({path:`${dir}/${stage}-${theme}-${width}.png`, animations:'disabled'});
      const axe = await new AxeBuilder({page}).include('#appTopbar').withRules(['label-content-name-mismatch','aria-prohibited-attr']).analyze();
      results.push({theme,width,violations:axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))});
    }
    await page.setViewportSize({width:1366,height:768});
    const trigger=page.locator('.profile-trigger');
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('.profile-dropdown')).toHaveClass(/open/);
    await page.keyboard.press('Escape');
    await expect(trigger).toHaveAttribute('aria-expanded','false');
    await trigger.focus();
    await page.keyboard.press('Space');
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('#profileAvatarGender')).toBeVisible();
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({width:1366,height:768});
  const ai=page.locator('.ai-topbar-button');
  await ai.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/ai-assistant-prototype\.html/);
  await writeFile(`${dir}/${stage}-results.json`, JSON.stringify(results,null,2));
  for (const entry of results) {
    const ids=entry.violations.map(v=>v.id);
    if(stage==='before') { expect(ids).toContain('label-content-name-mismatch'); expect(ids).toContain('aria-prohibited-attr'); }
    else { expect(ids).not.toContain('label-content-name-mismatch'); expect(ids).not.toContain('aria-prohibited-attr'); }
  }
});
