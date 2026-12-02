import { test, expect } from '@playwright/test';
import { injectAxe } from 'axe-playwright';
import fs from 'node:fs/promises';

// Zakres: wariant DaisyUI + Radix (wyspa Dialog). Wariant Web Awesome przegrał
// porównanie (DS-08) i nie jest częścią tego repo.
const widths = [320, 375, 768, 991, 1440];
const themes = ['blanc', 'northfield'];

test('DaisyUI + Radix: zrzuty, axe 0 naruszeń, dialog Escape', async ({ page }) => {
  await fs.mkdir('artifacts/screenshots', { recursive: true });
  const rows = [];
  for (const theme of themes) for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/?theme=${theme}`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText('Odważne innowacje');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const buttonStyles = await page.evaluate(() => {
      const primary = document.querySelector('.ds-btn-primary');
      const ghost = document.querySelector('.ds-btn-ghost');
      return {
        primaryBorder: primary && getComputedStyle(primary).borderStyle,
        ghostBorder: ghost && getComputedStyle(ghost).borderStyle,
        primaryBackground: primary && getComputedStyle(primary).backgroundColor,
        ghostBackground: ghost && getComputedStyle(ghost).backgroundColor,
      };
    });
    expect(buttonStyles.primaryBorder).toBe('none');
    expect(buttonStyles.ghostBorder).toBe('none');
    expect(buttonStyles.primaryBackground).not.toBe(buttonStyles.ghostBackground);
    await page.screenshot({ path: `artifacts/screenshots/daisy-${theme}-${width}.png`, fullPage: true });
    await injectAxe(page);

    // Dialog Radix: axe w stanie otwartym, pułapka fokusu, Escape i powrót fokusu.
    const trigger = page.getByRole('button', { name: 'Porozmawiajmy' });
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('input')).toBeFocused();
    await expect(dialog).toHaveClass(/dialog-content/);
    const closeButton = page.getByRole('button', { name: 'Zamknij dialog' });
    const closeBox = await closeButton.boundingBox();
    expect(closeBox?.width).toBeGreaterThanOrEqual(48);
    expect(closeBox?.height).toBeGreaterThanOrEqual(48);
    await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)));

    const openAxe = await page.evaluate(async () => {
      const result = await window.axe.run(document, { resultTypes: ['violations'] });
      return result.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) }));
    });
    expect(openAxe, `axe open ${theme}/${width}`).toEqual([]);

    // Radix Dialog keeps keyboard focus inside the modal while it is open.
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      await expect.poll(() => page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    const axe = await page.evaluate(async () => {
      const result = await window.axe.run(document, { resultTypes: ['violations', 'passes'] });
      return {
        violations: result.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) })),
        passCount: result.passes.length,
      };
    });
    // Regresja: każde naruszenie axe musi wywrócić test.
    expect(axe.violations, `axe ${theme}/${width}`).toEqual([]);
    rows.push({ theme, width, axePasses: axe.passCount, axeViolations: axe.violations.length });
  }
  await fs.writeFile('artifacts/axe-summary.json', JSON.stringify(rows, null, 2));
});

test('Hero zachowuje rytm i mieści się w zakresie 768–991 px', async ({ page }) => {
  for (const width of [768, 991]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?theme=blanc');
    const hero = page.locator('[data-section="hero"]');
    await expect(hero).toHaveCSS('padding-top', '96px');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const geometry = await hero.evaluate(element => ({ right: element.getBoundingClientRect().right, viewport: window.innerWidth }));
    expect(geometry.right).toBeLessThanOrEqual(geometry.viewport);
  }
});

test('menu mobilne działa bez przepełnienia na 320 i 375 px', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const menuToggle = page.getByRole('button', { name: 'Menu' });
    const menu = page.locator('#mobile-navigation');
    await expect(menuToggle).toBeVisible();
    await expect(menu).toHaveAttribute('data-open', 'false');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await menuToggle.click();
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(menu).toHaveAttribute('data-open', 'true');
    await expect(menu.getByRole('link', { name: 'Obszary' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await menu.getByRole('link', { name: 'Obszary' }).click();
    await expect(menu).toHaveAttribute('data-open', 'false');
  }
});

test('motyw przełącza się bez nawigacji, zachowuje fokus i ma stan ARIA', async ({ page }) => {
  await page.goto('/?theme=blanc');
  const toggle = page.getByRole('button', { name: /Zmień motyw/ });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'northfield');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toBeFocused();
  await expect(page).toHaveURL(/theme=blanc/);
  await expect(page.locator('.skip-link')).toHaveAttribute('href', '#main-content');
  await expect(page.locator('main')).toHaveAttribute('id', 'main-content');
  await expect(page.locator('main')).toHaveAttribute('tabindex', '-1');
  await expect(page.getByRole('link', { name: 'Metoda' })).toHaveAttribute('href', '#proces');
});

test('LanguageSwitcher: aria-current, DS-02 i axe na obu motywach', async ({ page }) => {
  for (const theme of themes) for (const width of [320, 375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/?theme=${theme}&lang=en`);
    await page.waitForLoadState('networkidle');

    const languageLinks = page.locator('.language-link');
    await expect(languageLinks).toHaveCount(2);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.locator('.language-link[data-language="en"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.language-link[data-language="pl"]')).not.toHaveAttribute('aria-current');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    const styles = await languageLinks.evaluateAll(links => links.map(link => {
      const style = getComputedStyle(link);
      return { border: style.borderStyle, radius: style.borderRadius, shadow: style.boxShadow, height: link.getBoundingClientRect().height };
    }));
    for (const style of styles) {
      expect(style.border).toBe('none');
      expect(style.radius).toBe('0px');
      expect(style.shadow).toBe('none');
      expect(style.height).toBeGreaterThanOrEqual(48);
    }

    await expect(page.locator('[data-theme-toggle]')).toHaveCSS('min-height', '48px');

    await injectAxe(page);
    const axe = await page.evaluate(async () => (await window.axe.run(document)).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })));
    expect(axe, `axe language switcher ${theme}/${width}`).toEqual([]);

    await page.goto(`/?theme=${theme}&lang=pl`);
    await expect(page.locator('.language-link[data-language="pl"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.language-link[data-language="en"]')).not.toHaveAttribute('aria-current');
  }
});
