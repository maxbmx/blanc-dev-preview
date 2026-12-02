import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Podgląd na dev.blanc.pl (GitHub Pages, custom domain z korzenia domeny).
export default defineConfig({
  site: 'https://dev.blanc.pl',
  base: '/',
  integrations: [react()],
});
