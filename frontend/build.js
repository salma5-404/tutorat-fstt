// Compile l'interface dans dist/ ; le serveur Express la distribue ensuite.
import * as esbuild from 'esbuild';
import { cpSync, rmSync } from 'node:fs';

process.chdir(import.meta.dirname);
const veille = process.argv.includes('--watch');
rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });

const options = {
  absWorkingDir: import.meta.dirname,
  entryPoints: { app: 'src/main.jsx' },
  bundle: true,
  outdir: 'dist/assets',
  jsx: 'automatic',
  external: ['/fonts/*'],
  minify: !veille,
  sourcemap: veille,
  define: { 'process.env.NODE_ENV': veille ? '"development"' : '"production"' },
  logLevel: 'info',
};
if (veille) await (await esbuild.context(options)).watch();
else await esbuild.build(options);
