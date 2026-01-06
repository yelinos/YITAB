import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import fs from 'fs';
import progress from 'vite-plugin-progress';

const prepareBuilds = ({ enabled }) => ({
  name: 'prepareBuilds',
  closeBundle() {
    if (!enabled) {
      return;
    }

    const buildDir = path.resolve(__dirname, './build');
    const distDir = path.resolve(__dirname, './dist');
    if (!fs.existsSync(distDir)) {
      return;
    }

    fs.rmSync(buildDir, { recursive: true, force: true });
    fs.mkdirSync(buildDir, { recursive: true });

    const copyBuild = ({ browser, manifestFile, includeLocales = false }) => {
      const outDir = path.resolve(buildDir, browser);
      fs.mkdirSync(outDir, { recursive: true });

      fs.copyFileSync(path.resolve(__dirname, manifestFile), path.resolve(outDir, './manifest.json'));
      fs.copyFileSync(
        path.resolve(__dirname, './manifest/background.js'),
        path.resolve(outDir, './background.js'),
      );

      if (includeLocales) {
        fs.cpSync(path.resolve(__dirname, './manifest/_locales'), path.resolve(outDir, './_locales'), {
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
      target: 'esnext', // Use modern JavaScript features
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
        '@': path.resolve(__dirname, './src'),
        i18n: path.resolve(__dirname, './src/i18n'),
        components: path.resolve(__dirname, './src/components'),
        config: path.resolve(__dirname, './src/config'),
        features: path.resolve(__dirname, './src/features'),
        lib: path.resolve(__dirname, './src/lib'),
        scss: path.resolve(__dirname, './src/scss'),
        translations: path.resolve(__dirname, './src/i18n/locales'),
        utils: path.resolve(__dirname, './src/utils'),
      },
    },
    css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
  };
});
