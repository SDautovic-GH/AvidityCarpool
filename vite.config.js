import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

function computeAppVersion() {
  let major = '1';
  try {
    const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
    major = String(pkg.version || '1.0.0').split('.')[0] || '1';
  } catch {
    // keep default major version
  }

  const now = new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const isoDate = `${yyyy}-${mm}-${dd}`;

  let dailyNum = 1;
  try {
    const out = execSync(`git rev-list --count --since="${isoDate}T00:00:00Z" HEAD`, {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    const parsed = Number.parseInt(out, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      dailyNum = parsed;
    }
  } catch {
    // fallback to 1 when git history is unavailable
  }

  return `${major}.${yyyy}.${mm}.${dd}.${dailyNum}`;
}

const buildId = String(Date.now());
const appVersion = computeAppVersion();

const emitVersionPlugin = () => ({
  name: 'emit-version-json',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'version.json',
      source: JSON.stringify({ buildId, version: appVersion }),
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), emitVersionPlugin()],
  define: {
    __APP_BUILD_ID__: JSON.stringify(buildId),
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  base: '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          vendor: ['react', 'react-dom', 'lucide-react'],
        },
      },
    },
  },
});
