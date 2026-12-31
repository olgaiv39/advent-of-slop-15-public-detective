import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

function toolEntry(): Plugin {
  const publicId = 'virtual:tool-entry';
  const moduleId = '\0' + publicId;
  let build = false;
  return {
    name: 'public-files-tool-entry',
    configResolved(config) { build = config.command === 'build'; },
    resolveId(id) { return id === publicId ? moduleId : undefined; },
    load(id) {
      if (id !== moduleId) return;
      if (!build) return 'export default "/src/tools.ts";';
      const reference = this.emitFile({
        type: 'chunk',
        id: fileURLToPath(new URL('./src/tools.ts', import.meta.url)),
        preserveSignature: 'strict',
      });
      // A fresh URL can retry a network failure cached by the browser module map.
      return `export default import.meta.ROLLUP_FILE_URL_${reference};`;
    },
  };
}

export default defineConfig({
  // Relative links support a Pages repository subpath or a container root.
  base: './',
  plugins: [toolEntry()],
});
