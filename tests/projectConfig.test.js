import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) =>
  JSON.parse(readFileSync(path.join(rootDir, relativePath), 'utf8'));

const packageJson = readJson('package.json');
const manifests = [readJson('manifest/chrome.json'), readJson('manifest/firefox.json')];

describe('project configuration', () => {
  test('keeps package and extension versions synchronized', () => {
    manifests.forEach((manifest) => expect(manifest.version).toBe(packageJson.version));
  });

  test('declares the runtime permissions used by both browser builds', () => {
    const requiredPermissions = ['bookmarks', 'geolocation', 'search', 'storage'];
    manifests.forEach((manifest) => {
      expect([...manifest.permissions].sort()).toEqual(requiredPermissions);
      expect(manifest.host_permissions).not.toContain('https://query.asilu.com/*');
    });
  });

  test('uses one portable Bun dependency definition', () => {
    expect(packageJson.packageManager).toMatch(/^bun@/);
    expect(existsSync(path.join(rootDir, 'bun.lock'))).toBe(true);
    expect(existsSync(path.join(rootDir, 'package-lock.json'))).toBe(false);
    expect(packageJson.dependencies.yitab).toBeUndefined();
    expect(packageJson.dependencies['@rollup/rollup-linux-x64-gnu']).toBeUndefined();
  });
});
