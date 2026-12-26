import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const src = (p: string) => path.resolve(import.meta.dirname, 'src', p);
/** The sales demo files are for previews. A normal build does not publish them. */
const withoutDemoFiles = (keep: boolean): Plugin => ({
  name: 'without-demo-files',
  apply: 'build',
  closeBundle() {
    if (keep) return;
    for (const f of ['Drevo-Center-Demo.mp4', 'Drevo-Center-Pitch-Deck.pptx', 'Drevo-Student-App-Guide.html', 'presentation-assets']) fs.rmSync(path.resolve(import.meta.dirname, 'dist', f), { recursive: true, force: true });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');
  return {
    plugins: [react(), tailwindcss(), withoutDemoFiles(env.VITE_PREVIEW_FEATURES === 'true')],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@app': src('app'), '@core': src('core'), '@platform': src('platform'), '@navigation': src('navigation'),
        '@features': src('features'), '@shared': src('shared'), '@assets': src('assets'),
        '@components': src('components'), '@hooks': src('hooks'), '@theme': src('theme'), '@helpers': src('helpers'), '@icons': src('icons'),
      },
    },
  };
});
