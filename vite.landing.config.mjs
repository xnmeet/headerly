import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  root: 'landing',
  base: './',
  plugins: [react(),{
    name:'headerly-editor-preview',
    configureServer(server){
      const directory=fileURLToPath(new URL('./outputs/extension/',import.meta.url));
      server.middlewares.use((req,_res,next)=>{
        if(/^\/demo\/(popup\.html|ui\.js|ui\.css|ui-dist\.js)(\?|$)/.test(req.url||'')){
          req.url='/@fs/'+directory+req.url.slice('/demo/'.length);
        }
        next();
      });
    },
  }],
  build: { outDir: '../outputs/landing', emptyOutDir: true },
});
