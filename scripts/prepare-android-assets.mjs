import fs from 'node:fs';
import path from 'node:path';

/**
 * Prepares high-resolution icon and splash source files in ./assets/
 * so `@capacitor/assets generate --android` automatically builds
 * Android adaptive icons, mipmaps, and splash screens matching Arcade Hub's branding.
 */
const rootDir = process.cwd();
const assetsDir = path.join(rootDir, 'assets');
const sourceIcon = path.join(rootDir, 'public', 'pwa-512x512.png');
const sourceMaskable = path.join(rootDir, 'public', 'pwa-maskable-512x512.png');

if (!fs.existsSync(sourceIcon)) {
  console.error('[prepare-android-assets] Missing public/pwa-512x512.png');
  process.exit(1);
}

fs.mkdirSync(assetsDir, { recursive: true });

const copyTargets = [
  { src: sourceIcon, dest: path.join(assetsDir, 'icon-only.png') },
  { src: fs.existsSync(sourceMaskable) ? sourceMaskable : sourceIcon, dest: path.join(assetsDir, 'icon-foreground.png') },
  { src: sourceIcon, dest: path.join(assetsDir, 'splash.png') },
  { src: sourceIcon, dest: path.join(assetsDir, 'splash-dark.png') },
];

for (const { src, dest } of copyTargets) {
  fs.copyFileSync(src, dest);
}

const backendUrl = process.env.VITE_BACKEND_URL || process.env.APP_URL || '';
console.log('[prepare-android-assets] Android source icons & splash assets ready in ./assets/');
if (backendUrl) {
  console.log(`[prepare-android-assets] Shared backend URL configured: ${backendUrl}`);
} else {
  console.log(
    '[prepare-android-assets] Tip: set VITE_BACKEND_URL=https://tu-dominio.com before building so the Android APK connects to your shared Arcade Hub backend.'
  );
}
