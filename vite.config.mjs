import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import fs from 'fs';
import progress from 'vite-plugin-progress';

const ROOT_DIR = import.meta.dirname;

const prepareBuilds = ({ enabled }) => ({
  name: 'prepareBuilds',
  closeBundle() {
    if (!enabled) {
      return;
    }

    const buildDir = path.resolve(ROOT_DIR, './build');
    const distDir = path.resolve(ROOT_DIR, './dist');
    if (!fs.existsSync(distDir)) {
      return;
    }

    fs.rmSync(buildDir, { recursive: true, force: true });
    fs.mkdirSync(buildDir, { recursive: true });

    const copyBuild = ({ browser, manifestFile, includeLocales = false }) => {
      const outDir = path.resolve(buildDir, browser);
      fs.mkdirSync(outDir, { recursive: true });

      fs.copyFileSync(path.resolve(ROOT_DIR, manifestFile), path.resolve(outDir, './manifest.json'));
      fs.copyFileSync(
        path.resolve(ROOT_DIR, './manifest/background.js'),
        path.resolve(outDir, './background.js'),
      );

      if (includeLocales) {
        fs.cpSync(path.resolve(ROOT_DIR, './manifest/_locales'), path.resolve(outDir, './_locales'), {
          recursive: true,
        });
      }

      fs.cpSync(distDir, outDir, { recursive: true });
    };

    copyBuild({ browser: 'chrome', manifestFile: './manifest/chrome.json', includeLocales: true });
    copyBuild({ browser: 'firefox', manifestFile: './manifest/firefox.json' });
  },
});

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isProd = mode === 'production';
  const shouldPrepareBuilds = command === 'build' && isProd;

  return {
    define: { __APP_ENV__: JSON.stringify(env.APP_ENV) },
    plugins: [react(), prepareBuilds({ enabled: shouldPrepareBuilds }), progress()],
    server: { open: true, hmr: { protocol: 'ws', host: 'localhost' } },
    build: {
      target: 'es2022',
      minify: isProd ? 'esbuild' : false,
      sourcemap: !isProd,
      rollupOptions: {
        output: {
          manualChunks: undefined, // Let Vite handle chunking automatically to avoid circular dependency issues
        },
      },
    },
    resolve: {
      extensions: ['.js', '.jsx'],
      alias: {
        '@': path.resolve(ROOT_DIR, './src'),
        i18n: path.resolve(ROOT_DIR, './src/i18n'),
        components: path.resolve(ROOT_DIR, './src/components'),
        config: path.resolve(ROOT_DIR, './src/config'),
        features: path.resolve(ROOT_DIR, './src/features'),
        hooks: path.resolve(ROOT_DIR, './src/hooks'),
        lib: path.resolve(ROOT_DIR, './src/lib'),
        scss: path.resolve(ROOT_DIR, './src/scss'),
        translations: path.resolve(ROOT_DIR, './src/i18n/locales'),
        utils: path.resolve(ROOT_DIR, './src/utils'),
      },
    },
    css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
  };
});
