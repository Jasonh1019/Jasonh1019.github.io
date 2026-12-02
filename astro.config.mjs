// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://jasonh1019.github.io',
  integrations: [mdx()],
  image: { service: passthroughImageService() },
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
