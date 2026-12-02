import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'landing',
  base: './',
  plugins: [react()],
  build: { outDir: '../outputs/landing', emptyOutDir: true },
});
