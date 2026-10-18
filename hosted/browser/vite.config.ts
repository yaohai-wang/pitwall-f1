import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig({root:path.resolve('browser'),plugins:[react()],resolve:{alias:{'@':path.resolve('.'),'next/link':path.resolve('browser/Link.tsx'),'next/navigation':path.resolve('browser/navigation.tsx')}},define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:path.resolve('dist/client'),emptyOutDir:false,assetsDir:'browser-assets'},publicDir:false});
