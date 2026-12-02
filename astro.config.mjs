import { defineConfig } from 'astro/config';

// Project site: https://objectivedj.github.io/at-mobile-mechanics/
// For a custom domain served from the root, change `base` to '/' and
// `site` to the new origin. See the README.
export default defineConfig({
  site: 'https://objectivedj.github.io',
  base: '/at-mobile-mechanics',
  trailingSlash: 'always',
});
