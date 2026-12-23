import { defineConfig, type Plugin } from "vite";
import { resolve } from "node:path";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const gateway = "https://gateway.megriva.com";
const proxy = {
  "/gobbler": { target: gateway, changeOrigin: true, ws: true, secure: true },
};

function offlineShell(): Plugin {
  return {
    name: "gobbler-offline-shell",
    apply: "build",
    closeBundle() {
      const dir = resolve("dist");
      const files = [
        "index.html",
        "icon.png",
        "icon-192.png",
        "icon-512.png",
        "manifest.webmanifest",
        ...readdirSync(resolve(dir, "assets")).map((name) => "assets/" + name),
      ];
      const digest = createHash("sha256");
      for (const file of files) digest.update(readFileSync(resolve(dir, file)));
      const cache = "gobbler-shell-" + digest.digest("hex").slice(0, 16);
      writeFileSync(
        resolve(dir, "sw.js"),
        `
const CACHE = ${JSON.stringify(cache)};
const ASSETS = ${JSON.stringify(files.map((file) => "/" + file))};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('gobbler-shell-') && k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/gobbler/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then(c=>c.match('/index.html'))));
  } else if (ASSETS.includes(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(u.pathname)).then(r => r || fetch(e.request)));
  }
});
`,
      );
    },
  };
}
export default defineConfig({
  plugins: [offlineShell()],
  resolve: { dedupe: ["react", "react-dom"] },
  esbuild: { jsx: "automatic" },
  server: { proxy },
  preview: { proxy },
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("/node_modules/")) return;
          if (
            id.includes("/node_modules/react/") ||
            id.includes("/node_modules/react-dom/") ||
            id.includes("/node_modules/scheduler/")
          )
            return "react-vendor";
          if (
            id.includes("/node_modules/axios/") ||
            id.includes("/node_modules/@microsoft/signalr/")
          )
            return "api-vendor";
          if (id.includes("/node_modules/lucide-react/")) return "icons";
        },
      },
    },
  },
});
