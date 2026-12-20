import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// En desarrollo Vite no se arranca solo: lo usa server/index.ts como middleware (npm run dev).
export default defineConfig({
  plugins: [svelte()],
});
