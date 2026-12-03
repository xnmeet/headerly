import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {fileURLToPath,URL} from 'node:url';
export default defineConfig({
  root:'src', base:'./', publicDir:'../extension',
  plugins:[react(),tailwindcss()],
  resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},
  build:{
    outDir:'../outputs/extension',emptyOutDir:true,
    rollupOptions:{input:'src/popup.html',output:{entryFileNames:'ui.js',chunkFileNames:'ui-[name].js',assetFileNames:'ui.[ext]'}}
  }
});
