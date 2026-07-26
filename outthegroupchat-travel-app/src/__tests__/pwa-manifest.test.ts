/**
 * Guards the PWA web app manifest (BUILD_PLAN Day 14 M1). Asserts the static
 * public/manifest.json stays installable — required fields present, standalone
 * display, brand theme colors, and at least one icon that actually exists in
 * public/. A broken manifest silently disables install, so this is a cheap gate.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const publicDir = join(process.cwd(), 'public');
const manifest = JSON.parse(
  readFileSync(join(publicDir, 'manifest.json'), 'utf8')
) as {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: { src: string; sizes: string; type: string; purpose?: string }[];
};

describe('PWA manifest', () => {
  it('declares the required installability fields', () => {
    expect(manifest.name).toContain('OutTheGroupchat');
    expect(manifest.short_name).toBe('OutTheGroupchat');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
  });

  it('uses the brand dark theme for both theme and background', () => {
    expect(manifest.theme_color).toBe('#15110E');
    expect(manifest.background_color).toBe('#15110E');
  });

  it('provides at least one icon and each icon file exists in public/', () => {
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith('/')).toBe(true);
      expect(existsSync(join(publicDir, icon.src.replace(/^\//, '')))).toBe(true);
    }
  });

  it('includes a maskable icon for adaptive home-screen display', () => {
    expect(manifest.icons.some((i) => i.purpose?.includes('maskable'))).toBe(true);
  });

  it('ships an offline fallback shell that the service worker precaches', () => {
    expect(existsSync(join(publicDir, 'offline.html'))).toBe(true);
    expect(existsSync(join(publicDir, 'sw.js'))).toBe(true);
  });
});
