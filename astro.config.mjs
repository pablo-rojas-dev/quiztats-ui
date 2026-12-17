import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { localGuides } from './scripts/local-guides.mjs';
import tailwindcss from '@tailwindcss/vite';

const [owner, repo] = (process.env.GITHUB_REPOSITORY || '').split('/');
const inferredBase = owner && repo && repo.toLowerCase() !== `${owner.toLowerCase()}.github.io` ? `/${repo}` : '/';
const base = process.env.QUIZTATS_BASE ?? inferredBase;
const site = process.env.QUIZTATS_SITE || (owner ? `https://${owner}.github.io` : undefined);

export default defineConfig({
  output: 'static',
  site,
  base,
  trailingSlash: 'always',
  integrations: [react()],
  server: { host: '127.0.0.1' },
  vite: { plugins: [tailwindcss(), localGuides(base)], server: { hmr: false } },
});
