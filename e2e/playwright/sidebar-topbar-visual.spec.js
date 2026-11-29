import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { installLocalOnlyNetworkGuard, openCases } from './helpers.js';

const viewports = [[320,400],[320,568],[360,640],[390,844],[768,1024],[1024,400],[1024,480],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080],[1848,851]];
const output = 'docs/ui-ux-audit/sidebar-topbar-redesign/screenshots/after';
const geometryForReport = {};

test('shared sidebar and topbar screenshots and authenticated interaction regression', async ({ page }) => {
  test.setTimeout(240_000);
  await mkdir(output, { recursive: true });
  await installLocalOnlyNetworkGuard(page);
  await openCases(page);
  await page.goto('/CaseTrack/pages/dashboard.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(900);
  await page.evaluate(() => { localStorage.setItem('caseTrackTheme', 'dark'); });
  await page.reload({ waitUntil: 'domcontentloaded' });

  for (const theme of ['dark', 'light']) {
    if ((theme === 'light') !== (await page.locator('body').evaluate(body => body.classList.contains('light-theme')))) {
      await page.locator('#themeToggle').click();
    }
    await expect(page.locator('body')).toHaveClass(theme === 'light' ? /light-theme/ : /(?!light-theme)/);
    for (const [width, height] of viewports) {
      await page.setViewportSize({ width, height });
      const mobileDrawer = width <= 780;
      if (mobileDrawer) {
        await page.locator('.menu').click();
        await expect.poll(async () => Math.abs(await page.locator('#appSidebar').evaluate(node => node.getBoundingClientRect().left))).toBeLessThan(1);
      }
      await page.screenshot({ path: path.join(output, `${theme}-${width}x${height}.png`) });
      const metrics = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const sidebar = document.querySelector('#appSidebar');
        const art = document.querySelector('.sidebar-police-artwork');
        const artBox = art.getBoundingClientRect();
        const navBox = document.querySelector('#sidebarNav').getBoundingClientRect();
        const sidebarBox = sidebar.getBoundingClientRect();
        return {
          header: rect('#appTopbar').height,
          brand: rect('#appSidebar .brand').height,
          sidebarHeight: rect('#appSidebar').height,
          sidebarTop: rect('#appSidebar').top,
          sidebarWidth: rect('#appSidebar').width,
          sidebarLeft: rect('#appSidebar').left,
          brandTop: rect('#appSidebar .brand').top,
          brandMarkTop: rect('#appSidebar .brand-mark').top,
          brandTextTop: rect('#appSidebar .brand strong').top,
          topbarTop: rect('#appTopbar').top,
          searchTop: rect('#appTopbar .search').top,
          themeToggleTop: rect('#themeToggle').top,
          notificationTop: rect('#notificationToggle').top,
          notificationBadgeTop: (() => { const node=document.querySelector('#notificationToggle'), box=node.getBoundingClientRect(), badge=getComputedStyle(node,'::after'); return box.top + parseFloat(badge.top || '0'); })(),
          avatarTop: rect('#appTopbar .avatar').top,
          profileTriggerTop: rect('#appTopbar .profile-trigger').top,
          navVisibleCount: [...document.querySelectorAll('#sidebarNav .nav-item')].filter(node => !node.hidden).length,
          sidebarScrolls: sidebar.scrollHeight > sidebar.clientHeight + 1,
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
          sidebarBackgroundImage: getComputedStyle(sidebar).backgroundImage,
          artLoaded: art.complete && art.naturalWidth > 0,
          artVisible: getComputedStyle(art).visibility !== 'hidden' && artBox.width > 0 && artBox.height > 0,
          artRatio: artBox.width / artBox.height,
          sourceRatio: art.naturalWidth / art.naturalHeight,
          artWithinSidebar: artBox.left >= sidebarBox.left - .5 && artBox.right <= sidebarBox.right + .5 && artBox.bottom <= sidebarBox.bottom + .5,
          artBelowNavigation: artBox.top >= navBox.bottom - .5,
          artPointerEvents: getComputedStyle(art).pointerEvents,
          headerControlsFit: ['#appTopbar .search', '#themeToggle', '#notificationToggle', '#appTopbar .avatar', '#appTopbar .profile-trigger']
            .map(selector => { const node=document.querySelector(selector); if (!node) return false; const box=node.getBoundingClientRect(); const topbar=document.querySelector('#appTopbar').getBoundingClientRect(); return box.width === 0 || (box.top >= topbar.top - .5 && box.bottom <= topbar.bottom + .5); })
            .every(Boolean)
        };
      });
      if ((width === 1366 && height === 768) || (width === 1024 && height === 480) || (width === 1024 && height === 400) || (width === 320 && height === 568) || (width === 320 && height === 400)) geometryForReport[`${theme}-${width}x${height}`] = metrics;
      expect(metrics.header, `${width}x${height}: header heights differ`).toBe(metrics.brand);
      expect(metrics.header, `${width}x${height}: compact header is too tall`).toBeLessThanOrEqual(60);
      expect(metrics.sidebarHeight, `${width}x${height}: sidebar must fill the viewport`).toBe(height);
      expect(metrics.sidebarTop, `${width}x${height}: sidebar starts at viewport top`).toBe(0);
      if (mobileDrawer) expect(Math.abs(metrics.sidebarLeft), `${width}x${height}: open drawer must be fully onscreen`).toBeLessThan(1);
      expect(metrics.brandTop, `${width}x${height}: brand aligns with sidebar top`).toBe(metrics.sidebarTop);
      expect(metrics.topbarTop, `${width}x${height}: topbar starts at viewport top`).toBe(0);
      expect(metrics.navVisibleCount, `${width}x${height}: navigation items are missing`).toBe(8);
      expect(metrics.sidebarScrolls, `${width}x${height}: sidebar should not scroll`).toBe(false);
      expect(metrics.horizontalOverflow, `${width}x${height}: page has horizontal overflow`).toBe(false);
      expect(metrics.headerControlsFit, `${width}x${height}: header control is clipped`).toBe(true);
      expect(metrics.sidebarBackgroundImage, `${width}x${height}: scenic wallpaper must be removed`).toBe('none');
      expect(metrics.artLoaded, `${width}x${height}: transparent artwork must load`).toBe(true);
      expect(metrics.artWithinSidebar, `${width}x${height}: artwork must stay inside the sidebar`).toBe(true);
      expect(metrics.artBelowNavigation, `${width}x${height}: artwork must not overlap navigation`).toBe(true);
      expect(metrics.artPointerEvents, `${width}x${height}: artwork must not intercept clicks`).toBe('none');
      if (height > 440) {
        expect(metrics.artVisible, `${width}x${height}: artwork should be visible when space is available`).toBe(true);
        expect(Math.abs(metrics.artRatio - metrics.sourceRatio), `${width}x${height}: artwork proportions must be preserved`).toBeLessThan(.01);
      } else {
        expect(metrics.artVisible, `${width}x${height}: artwork should hide when the rail has insufficient height`).toBe(false);
      }
      if (mobileDrawer) {
        await page.keyboard.press('Escape');
        await expect(page.locator('#appSidebar')).not.toHaveClass(/open/);
      }
    }
  }

  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(page.locator('#sidebarNav .nav-item.active')).toHaveCount(1);
  await expect(page.locator('#adminPanelNav')).toBeHidden();
  await page.evaluate(() => { localStorage.setItem('caseTrackTheme', 'dark'); });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const inactive = page.locator('#sidebarNav .nav-item:not(.active)').first();
  await inactive.hover();
  await expect(inactive).not.toHaveClass(/active/);
  await page.locator('#themeToggle').click();
  await expect(page.locator('body')).toHaveClass(/light-theme/);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).toHaveClass(/light-theme/);
  await page.locator('#themeToggle').click();
  await expect(page.locator('body')).not.toHaveClass(/light-theme/);
  await page.locator('#notificationToggle').click();
  await expect(page.locator('#notificationPanel')).toHaveClass(/show/);
  await page.locator('#notificationToggle').click();
  await page.locator('.profile-trigger').click();
  await expect(page.locator('.profile-dropdown')).toHaveClass(/open/);
  await page.locator('.profile-trigger').click();
  await page.locator('#globalSearch').fill('synthetic search check');
  await expect(page.locator('#globalSearch')).toHaveValue('synthetic search check');
  await page.setViewportSize({ width: 1024, height: 480 });
  await page.locator('.content > :first-child').evaluate(node => { node.style.minHeight = '1400px'; });
  await page.locator('.content').evaluate(content => { content.scrollTop = content.scrollHeight; });
  await expect.poll(() => page.locator('#appTopbar').evaluate(node => Math.round(node.getBoundingClientRect().top))).toBe(0);
  await expect.poll(() => page.locator('#appSidebar').evaluate(node => Math.round(node.getBoundingClientRect().top))).toBe(0);
  await expect.poll(() => page.locator('.content').evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('.menu').click();
  await expect(page.locator('#appSidebar')).toHaveClass(/open/);
  await page.locator('#mobileNavBackdrop').click({ position: { x: 300, y: 50 } });
  await expect(page.locator('#appSidebar')).not.toHaveClass(/open/);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.locator('.profile-trigger').click();
  await page.locator('#pd-logout').click();
  await expect(page).toHaveURL(/login\.html/);
  console.log('SHELL_GEOMETRY', JSON.stringify(geometryForReport));
});

