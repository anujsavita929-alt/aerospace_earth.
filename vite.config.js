import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { cpSync } from 'node:fs';
import path from 'node:path';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function copyTexturesPlugin() {
  return {
    name: 'copy-textures',
    closeBundle() {
      cpSync(
        path.join(rootDir, 'threejs-earth', 'textures'),
        path.join(rootDir, 'dist', 'textures'),
        { recursive: true }
      );
    },
  };
}

export default defineConfig({
  root: 'threejs-earth',
  build: {
    outDir: path.join(rootDir, 'dist'),
    emptyOutDir: true,
  },
  plugins: [copyTexturesPlugin()],
});
