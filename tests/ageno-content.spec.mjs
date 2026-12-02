import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Regresja: wszystkie strony i wpisy zaimportowane z ageno.pl muszą mieć trasę
// i renderować treść (nie pustą stronę ani 404).
const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'ageno');
const pages = JSON.parse(readFileSync(join(dataDir, 'pages.json'), 'utf8'));
const posts = JSON.parse(readFileSync(join(dataDir, 'posts.json'), 'utf8'));

const routes = [
  '/ageno/',
  '/ageno/blog/',
  ...pages
    .filter((p) => p.slug !== 'strona-glowna' && p.slug !== 'blog')
    .map((p) => `/ageno/${p.slug}/`),
  ...posts.map((p) => `/ageno/blog/${p.slug}/`),
];

test('ageno content: 22 pages and 10 posts are routed and render', () => {
  expect(pages).toHaveLength(22);
  expect(posts).toHaveLength(10);
  expect(routes).toHaveLength(32);
});

for (const route of routes) {
  test(`renders ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    // Pozytywna asercja: trasa musi zwrócić własną treść, a nie fallback prototypu.
    await expect(page.locator('main .ageno-content, main .ageno-list')).toHaveCount(1);
    await expect(page.locator('article.ageno-content style')).toHaveCount(0);
  });
}

test('blog listing links to all 10 posts', async ({ page }) => {
  await page.goto('/ageno/blog/');
  for (const post of posts) {
    await expect(page.locator(`a[href="/ageno/blog/${post.slug}/"]`)).toHaveCount(1);
  }
});
