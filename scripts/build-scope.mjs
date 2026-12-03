import {build} from 'vite';
await build({configFile:false,publicDir:false,build:{outDir:'outputs/extension',emptyOutDir:false,lib:{entry:'src/lib/scope-compiler.js',name:'HeaderlyScopeBundle',formats:['iife'],fileName:()=> 'scope-compiler.js'},rollupOptions:{output:{banner:'globalThis.initializeHeaderlyScope = () => { if (globalThis.HeaderlyScope) return;',footer:'};'}},minify:true}});
