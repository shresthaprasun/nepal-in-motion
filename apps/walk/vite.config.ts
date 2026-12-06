import { defineConfig, type Plugin } from "vite";
import { viteApiPlugin } from "./server/viteApiPlugin.ts";

const SHELL_CACHE_NAME = "nepal-walk-shell-v1";
const OFFLINE_CACHE_NAME = "nepal-walk-offline-v1";

function buildManifestJson(): string {
  return JSON.stringify(
    {
      name: "nepal-invites/walks — Living Heritage Audio Walks",
      short_name: "Nepal Walks",
      description:
        "Self-guided 2.5D illustrated maps, etiquette guidance, and offline audio walks for Nepal's living heritage sites.",
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      background_color: "#FAF6EE",
      theme_color: "#9E2A2B",
      icons: [
        {
          src: "/icons/icon-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any maskable"
        },
        {
          src: "/icons/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable"
        },
        {
          src: "/icons/favicon.svg",
          sizes: "any",
          type: "image/svg+xml"
        }
      ]
    },
    null,
    2
  );
}

function buildServiceWorkerSource(precacheUrls: string[]): string {
  const serializedPrecache = JSON.stringify(Array.from(new Set(precacheUrls)), null, 2);

  return `const SHELL_CACHE = ${JSON.stringify(SHELL_CACHE_NAME)};
const OFFLINE_CACHE = ${JSON.stringify(OFFLINE_CACHE_NAME)};
const PRECACHE_URLS = ${serializedPrecache};

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: "reload" });
            if (response && response.status === 200) {
              await cache.put(url, response);
            }
          } catch {
            // Skip unavailable optional asset during install
          }
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (key !== SHELL_CACHE && key !== OFFLINE_CACHE) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );
      await self.clients.claim();
    })()
  );
});

function guessContentType(pathname, originalResponse) {
  const existing = originalResponse && originalResponse.headers
    ? originalResponse.headers.get("content-type")
    : null;
  if (existing) return existing;
  if (pathname.endsWith(".wav")) return "audio/wav";
  if (pathname.endsWith(".mp3")) return "audio/mpeg";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".json")) return "application/json";
  return "application/octet-stream";
}

function buildRangeResponse(fullResponse, arrayBuffer, rangeHeader, pathname) {
  const total = arrayBuffer.byteLength;
  const match = /^bytes=(\\d*)-(\\d*)$/i.exec(rangeHeader.trim());
  if (!match || (match[1] === "" && match[2] === "")) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + total }
    });
  }

  let start = match[1] ? Number.parseInt(match[1], 10) : 0;
  let end = match[2] ? Number.parseInt(match[2], 10) : total - 1;

  if (!match[1] && match[2]) {
    const suffixLength = Number.parseInt(match[2], 10);
    start = Math.max(0, total - suffixLength);
    end = total - 1;
  }

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start >= total ||
    end < start
  ) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + total }
    });
  }

  end = Math.min(end, total - 1);
  const sliced = arrayBuffer.slice(start, end + 1);
  const contentType = guessContentType(pathname, fullResponse);

  return new Response(sliced, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(sliced.byteLength),
      "Content-Range": "bytes " + start + "-" + end + "/" + total,
      "Accept-Ranges": "bytes"
    }
  });
}

async function handleSiteRequest(request, url) {
  const cache = await caches.open(OFFLINE_CACHE);
  const rangeHeader = request.headers.get("range");
  let decodedPath = null;
  try {
    const candidate = decodeURIComponent(url.pathname);
    if (candidate.startsWith("/sites/")) {
      decodedPath = candidate;
    }
  } catch {
    // Ignore malformed percent-encoding
  }

  let cached =
    (await cache.match(url.pathname)) || (await cache.match(request.url));
  if (!cached && decodedPath && decodedPath !== url.pathname) {
    cached = await cache.match(decodedPath);
  }

  if (cached) {
    if (rangeHeader) {
      const buf = await cached.arrayBuffer();
      return buildRangeResponse(cached, buf, rangeHeader, url.pathname);
    }
    return cached;
  }

  if (rangeHeader) {
    try {
      const fullRes = await fetch(url.pathname);
      if (fullRes && fullRes.status === 200) {
        await cache.put(url.pathname, fullRes.clone());
        const buf = await fullRes.arrayBuffer();
        return buildRangeResponse(fullRes, buf, rangeHeader, url.pathname);
      }
    } catch {
      // Fall through to direct request
    }
    return fetch(request);
  }

  const networkRes = await fetch(request);
  if (networkRes && networkRes.status === 200) {
    await cache.put(url.pathname, networkRes.clone());
  }
  return networkRes;
}

async function handleNavigateRequest(request) {
  const shellCache = await caches.open(SHELL_CACHE);
  try {
    const networkRes = await fetch(request);
    if (networkRes && networkRes.ok) {
      return networkRes;
    }
  } catch {
    // Offline fallback below
  }
  const fallback =
    (await shellCache.match("/index.html")) || (await shellCache.match("/"));
  if (fallback) {
    return fallback;
  }
  return new Response("Offline", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}

async function handleShellAssetRequest(request, url) {
  const shellCache = await caches.open(SHELL_CACHE);
  const cached =
    (await shellCache.match(url.pathname)) || (await shellCache.match(request));
  if (cached) {
    return cached;
  }
  const networkRes = await fetch(request);
  if (networkRes && networkRes.status === 200) {
    await shellCache.put(url.pathname, networkRes.clone());
  }
  return networkRes;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    return;
  }

  if (url.pathname.startsWith("/sites/")) {
    event.respondWith(handleSiteRequest(request, url));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigateRequest(request));
    return;
  }

  event.respondWith(handleShellAssetRequest(request, url));
});
`;
}

function collectBundleAssetUrls(
  bundle: Record<string, { type: string }>
): string[] {
  const urls: string[] = [];
  for (const [fileName, item] of Object.entries(bundle)) {
    if (
      (item.type === "chunk" || item.type === "asset") &&
      (fileName.endsWith(".js") || fileName.endsWith(".css"))
    ) {
      urls.push("/" + fileName.replace(/^\/+/, ""));
    }
  }
  return urls.sort();
}

function pwaAssetsPlugin(): Plugin {
  const basePrecache = [
    "/",
    "/index.html",
    "/manifest.webmanifest",
    "/icons/favicon.svg",
    "/icons/icon-192.png",
    "/icons/icon-512.png"
  ];

  return {
    name: "nepal-walk-pwa-assets",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === "/manifest.webmanifest") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
          res.end(buildManifestJson());
          return;
        }
        if (req.url === "/sw.js") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache");
          res.end(buildServiceWorkerSource(basePrecache));
          return;
        }
        next();
      });
    },
    generateBundle(_options, bundle) {
      const builtAssets = collectBundleAssetUrls(bundle);
      this.emitFile({
        type: "asset",
        fileName: "manifest.webmanifest",
        source: buildManifestJson()
      });
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: buildServiceWorkerSource([...basePrecache, ...builtAssets])
      });
    }
  };
}

export default defineConfig({
  oxc: {
    jsx: {
      runtime: "automatic"
    }
  },
  plugins: [viteApiPlugin(), pwaAssetsPlugin()],
  build: {
    outDir: "dist",
    sourcemap: false
  }
});
