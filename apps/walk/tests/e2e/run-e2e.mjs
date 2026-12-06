import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleApiRequest, resetInMemoryStateForTests } from "../../server/handlers.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WALK_ROOT = path.resolve(__dirname, "../..");
const DIST_DIR = path.join(WALK_ROOT, "dist");
const ORIGIN = "http://localhost:4173";

const HEADLESS_SHELL_CANDIDATES = [
  path.join(
    os.homedir(),
    "Library/Caches/ms-playwright/chromium_headless_shell-1194/chrome-mac/headless_shell"
  ),
  path.join(
    os.homedir(),
    "Library/Caches/ms-playwright/chromium_headless_shell-1194/chrome-mac-arm64/headless_shell"
  )
];

function findHeadlessShell() {
  for (const candidate of HEADLESS_SHELL_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  const cacheRoot = path.join(os.homedir(), "Library/Caches/ms-playwright");
  if (fs.existsSync(cacheRoot)) {
    for (const dir of fs.readdirSync(cacheRoot)) {
      if (dir.startsWith("chromium_headless_shell")) {
        const sub = path.join(cacheRoot, dir);
        for (const archDir of fs.readdirSync(sub)) {
          const bin = path.join(sub, archDir, "headless_shell");
          if (fs.existsSync(bin)) return bin;
        }
      }
    }
  }
  throw new Error("Could not find headless_shell binary in ~/Library/Caches/ms-playwright");
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
    case ".mjs":
      return "application/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".webmanifest":
      return "application/manifest+json; charset=utf-8";
    case ".webp":
      return "image/webp";
    case ".png":
      return "image/png";
    case ".svg":
      return "image/svg+xml";
    case ".wav":
      return "audio/wav";
    default:
      return "application/octet-stream";
  }
}

function resolveStaticFile(pathname) {
  const decoded = decodeURIComponent(pathname);
  const cleanRel = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const candidate = path.resolve(DIST_DIR, cleanRel);
  if (
    candidate.startsWith(DIST_DIR + path.sep) &&
    fs.existsSync(candidate) &&
    fs.statSync(candidate).isFile()
  ) {
    return candidate;
  }
  // Never SPA-fallback missing static assets (e.g. map-tiles, audio, icons, assets)
  if (path.extname(decoded)) {
    return null;
  }
  const fallback = path.join(DIST_DIR, "index.html");
  return fs.existsSync(fallback) ? fallback : null;
}

class CdpClient {
  constructor(binPath) {
    this.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "nepal-walk-e2e-"));
    this.proc = spawn(
      binPath,
      [
        "--no-sandbox",
        "--disable-gpu",
        "--headless",
        "--remote-debugging-pipe",
        `--user-data-dir=${this.userDataDir}`,
        "--autoplay-policy=no-user-gesture-required",
        "about:blank"
      ],
      { stdio: ["ignore", "pipe", "pipe", "pipe", "pipe"] }
    );
    this.cdpOut = this.proc.stdio[3];
    this.cdpIn = this.proc.stdio[4];
    this.buf = Buffer.alloc(0);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();

    this.cdpIn.on("data", (chunk) => {
      this.buf = Buffer.concat([this.buf, chunk]);
      let idx;
      while ((idx = this.buf.indexOf(0)) !== -1) {
        const raw = this.buf.subarray(0, idx).toString("utf8");
        this.buf = this.buf.subarray(idx + 1);
        const msg = JSON.parse(raw);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) {
            reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
          } else {
            resolve(msg.result);
          }
        } else if (msg.method) {
          for (const fn of this.listeners.get(msg.method) ?? []) {
            fn(msg);
          }
        }
      }
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.cdpOut.write(JSON.stringify(payload) + "\0");
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) {
      this.listeners.set(method, []);
    }
    this.listeners.get(method).push(fn);
  }

  close() {
    try {
      this.proc.kill("SIGKILL");
    } catch {
      // ignore
    }
    try {
      fs.rmSync(this.userDataDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(fn, timeoutMs = 10000, label = "condition") {
  const start = Date.now();
  let lastErr;
  while (Date.now() - start < timeoutMs) {
    try {
      const val = await fn();
      if (val) return val;
    } catch (err) {
      lastErr = err;
    }
    await sleep(60);
  }
  throw new Error(
    `Timed out waiting for ${label} after ${timeoutMs}ms${
      lastErr ? `: ${lastErr.message}` : ""
    }`
  );
}

class PageDriver {
  constructor(cdp, sessionId, tracker) {
    this.cdp = cdp;
    this.sessionId = sessionId;
    this.tracker = tracker;
  }

  async init() {
    await this.cdp.send("Page.enable", {}, this.sessionId);
    await this.cdp.send("Runtime.enable", {}, this.sessionId);
    await this.cdp.send("DOM.enable", {}, this.sessionId);
    await this.cdp.send("Network.enable", {}, this.sessionId);
  }

  async setViewport(width, height) {
    await this.cdp.send(
      "Emulation.setDeviceMetricsOverride",
      {
        width,
        height,
        deviceScaleFactor: 2,
        mobile: width < 768
      },
      this.sessionId
    );
  }

  async navigate(urlPath) {
    const fullUrl = urlPath.startsWith("http") ? urlPath : `${ORIGIN}${urlPath}`;
    await this.cdp.send("Page.navigate", { url: fullUrl }, this.sessionId);
    await this.waitForReady();
  }

  async reload() {
    await this.cdp.send("Page.reload", { ignoreCache: false }, this.sessionId);
    await this.waitForReady();
  }

  async waitForReady() {
    await waitFor(
      () =>
        this.eval(
          "document.readyState === 'complete' && document.body && document.body.innerText.trim().length > 0"
        ),
      10000,
      "document ready"
    );
    await sleep(150);
  }

  async eval(expr) {
    const res = await this.cdp.send(
      "Runtime.evaluate",
      {
        expression: `(() => { return (${expr}); })()`,
        awaitPromise: true,
        returnByValue: true
      },
      this.sessionId
    );
    if (res.exceptionDetails) {
      const msg =
        res.exceptionDetails.exception?.description ??
        res.exceptionDetails.text ??
        "Runtime evaluation error";
      throw new Error(msg);
    }
    return res.result?.value;
  }

  async waitForSelector(selector, timeoutMs = 10000) {
    return waitFor(
      () => this.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`),
      timeoutMs,
      `selector ${selector}`
    );
  }

  async click(selector) {
    await this.waitForSelector(selector);
    const box = await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    })()`);
    assert.ok(box && box.w > 0 && box.h > 0, `Element ${selector} is not visible`);
    await this.cdp.send(
      "Input.dispatchMouseEvent",
      {
        type: "mousePressed",
        x: box.x,
        y: box.y,
        button: "left",
        clickCount: 1
      },
      this.sessionId
    );
    await this.cdp.send(
      "Input.dispatchMouseEvent",
      {
        type: "mouseReleased",
        x: box.x,
        y: box.y,
        button: "left",
        clickCount: 1
      },
      this.sessionId
    );
    await sleep(120);
  }

  async type(selector, text) {
    await this.waitForSelector(selector);
    await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${JSON.stringify(text)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(80);
  }

  async drag(startX, startY, endX, endY) {
    await this.cdp.send(
      "Input.dispatchMouseEvent",
      { type: "mousePressed", x: startX, y: startY, button: "left", buttons: 1, clickCount: 1 },
      this.sessionId
    );
    await this.cdp.send(
      "Input.dispatchMouseEvent",
      { type: "mouseMoved", x: endX, y: endY, button: "left", buttons: 1 },
      this.sessionId
    );
    await this.cdp.send(
      "Input.dispatchMouseEvent",
      { type: "mouseReleased", x: endX, y: endY, button: "left", buttons: 0, clickCount: 1 },
      this.sessionId
    );
    await sleep(120);
  }

  async clickMapPin(selector) {
    await this.waitForSelector(selector);
    const history = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const state = await this.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        const map = document.querySelector('[data-testid="heritage-map"]');
        if (!el || !map) return null;
        const r = el.getBoundingClientRect();
        const m = map.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const inBounds =
          cx >= m.left + 16 &&
          cx <= m.right - 16 &&
          cy >= m.top + 16 &&
          cy <= m.bottom - 16;
        return {
          inBounds,
          cx,
          cy,
          mapLeft: m.left,
          mapTop: m.top,
          mapRight: m.right,
          mapBottom: m.bottom,
          mapCx: m.left + m.width / 2,
          mapCy: m.top + m.height / 2,
          mapW: m.width,
          mapH: m.height
        };
      })()`);
      assert.ok(state, `Missing pin or map for ${selector}`);
      history.push({ attempt, cx: state.cx, cy: state.cy, mapTop: state.mapTop, mapBottom: state.mapBottom });
      if (state.inBounds) {
        await this.cdp.send(
          "Input.dispatchMouseEvent",
          {
            type: "mousePressed",
            x: state.cx,
            y: state.cy,
            button: "left",
            buttons: 1,
            clickCount: 1
          },
          this.sessionId
        );
        await this.cdp.send(
          "Input.dispatchMouseEvent",
          {
            type: "mouseReleased",
            x: state.cx,
            y: state.cy,
            button: "left",
            buttons: 0,
            clickCount: 1
          },
          this.sessionId
        );
        await sleep(150);
        return;
      }
      if (attempt === 0) {
        const zoomOutDisabled = await this.eval(
          "Boolean(document.querySelector('[data-testid=\"map-zoom-out\"]')?.disabled)"
        );
        if (!zoomOutDisabled) {
          await this.click('[data-testid="map-zoom-out"]');
          continue;
        }
      }
      const stepX = Math.max(-state.mapW * 0.4, Math.min(state.mapW * 0.4, state.mapCx - state.cx));
      const stepY = Math.max(-state.mapH * 0.4, Math.min(state.mapH * 0.4, state.mapCy - state.cy));
      const dragOrigin = await this.eval(`(() => {
        const m = document.querySelector('[data-testid="heritage-map"]').getBoundingClientRect();
        const candidates = [
          [m.left + 24, m.bottom - 24],
          [m.right - 24, m.bottom - 24],
          [m.left + 24, m.top + 24],
          [m.left + m.width * 0.25, m.top + m.height * 0.75]
        ];
        for (const [x, y] of candidates) {
          const hit = document.elementFromPoint(x, y);
          if (!hit || !hit.closest('button')) return { x, y };
        }
        return { x: m.left + 24, y: m.bottom - 24 };
      })()`);
      const targetX = Math.max(8, Math.min(state.mapW - 8, dragOrigin.x + stepX));
      const targetY = Math.max(state.mapTop + 8, Math.min(state.mapBottom - 8, dragOrigin.y + stepY));
      await this.drag(dragOrigin.x, dragOrigin.y, targetX, targetY);
    }
    throw new Error(`Could not bring map pin ${selector} into viewport: ${JSON.stringify(history)}`);
  }

  async assertNoOverflow(label) {
    const metrics = await this.eval(
      "({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })"
    );
    assert.ok(
      metrics.scrollWidth <= metrics.innerWidth,
      `Horizontal overflow on ${label}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
    );
  }
}

async function run() {
  assert.ok(
    fs.existsSync(path.join(DIST_DIR, "index.html")),
    "dist/index.html missing — run `pnpm build` first"
  );
  assert.ok(
    fs.existsSync(path.join(DIST_DIR, "sw.js")),
    "dist/sw.js missing — run `pnpm build` first"
  );

  resetInMemoryStateForTests();
  const binPath = findHeadlessShell();
  const cdp = new CdpClient(binPath);

  const state = {
    offline: false,
    consoleErrors: [],
    pageErrors: [],
    failedHttpRequests: [],
    tileRequests: 0
  };

  try {
    await cdp.send("Target.setAutoAttach", {
      autoAttach: true,
      waitForDebuggerOnStart: false,
      flatten: true
    });
    await cdp.send("Fetch.enable", {
      patterns: [{ urlPattern: `${ORIGIN}/*` }]
    });

    cdp.on("Fetch.requestPaused", async (msg) => {
      const { requestId, request } = msg.params;
      const reqSessionId = msg.sessionId;
      const reqUrl = new URL(request.url);

      try {
        if (state.offline) {
          await cdp.send(
            "Fetch.failRequest",
            { requestId, errorReason: "InternetDisconnected" },
            reqSessionId
          );
          return;
        }

        if (reqUrl.pathname.startsWith("/api/")) {
          const headers = new Headers();
          for (const [k, v] of Object.entries(request.headers ?? {})) {
            headers.set(k, v);
          }
          const webReq = new Request(request.url, {
            method: request.method,
            headers,
            body:
              request.method !== "GET" &&
              request.method !== "HEAD" &&
              request.postData !== undefined
                ? request.postData
                : undefined
          });
          const apiRes = await handleApiRequest(webReq);
          const buf = Buffer.from(await apiRes.arrayBuffer());
          const resHeaders = [];
          apiRes.headers.forEach((value, name) => {
            resHeaders.push({ name, value });
          });
          await cdp.send(
            "Fetch.fulfillRequest",
            {
              requestId,
              responseCode: apiRes.status,
              responseHeaders: resHeaders,
              body: buf.toString("base64")
            },
            reqSessionId
          );
          return;
        }

        if (reqUrl.pathname.includes("/map-tiles/")) {
          state.tileRequests += 1;
        }

        const filePath = resolveStaticFile(reqUrl.pathname);
        if (!filePath) {
          state.failedHttpRequests.push(`404 ${reqUrl.pathname}`);
          await cdp.send(
            "Fetch.fulfillRequest",
            {
              requestId,
              responseCode: 404,
              responseHeaders: [{ name: "Content-Type", value: "text/plain" }],
              body: Buffer.from("Not Found").toString("base64")
            },
            reqSessionId
          );
          return;
        }

        const fileBuf = fs.readFileSync(filePath);
        const mime = getMimeType(filePath);
        const rangeHeader =
          request.headers?.Range ?? request.headers?.range ?? null;

        if (rangeHeader && /^bytes=(\d*)-(\d*)$/i.test(String(rangeHeader).trim())) {
          const m = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader).trim());
          const total = fileBuf.byteLength;
          let start = m[1] ? Number.parseInt(m[1], 10) : 0;
          let end = m[2] ? Number.parseInt(m[2], 10) : total - 1;
          if (!m[1] && m[2]) {
            start = Math.max(0, total - Number.parseInt(m[2], 10));
            end = total - 1;
          }
          end = Math.min(end, total - 1);
          const slice = fileBuf.subarray(start, end + 1);
          await cdp.send(
            "Fetch.fulfillRequest",
            {
              requestId,
              responseCode: 206,
              responseHeaders: [
                { name: "Content-Type", value: mime },
                { name: "Content-Length", value: String(slice.byteLength) },
                { name: "Content-Range", value: `bytes ${start}-${end}/${total}` },
                { name: "Accept-Ranges", value: "bytes" }
              ],
              body: slice.toString("base64")
            },
            reqSessionId
          );
          return;
        }

        await cdp.send(
          "Fetch.fulfillRequest",
          {
            requestId,
            responseCode: 200,
            responseHeaders: [
              { name: "Content-Type", value: mime },
              { name: "Content-Length", value: String(fileBuf.byteLength) },
              { name: "Accept-Ranges", value: "bytes" }
            ],
            body: fileBuf.toString("base64")
          },
          reqSessionId
        );
      } catch (err) {
        state.failedHttpRequests.push(`500 ${reqUrl.pathname}: ${err.message}`);
        await cdp.send(
          "Fetch.fulfillRequest",
          {
            requestId,
            responseCode: 500,
            responseHeaders: [{ name: "Content-Type", value: "text/plain" }],
            body: Buffer.from(err.message).toString("base64")
          },
          reqSessionId
        );
      }
    });

    cdp.on("Runtime.consoleAPICalled", (msg) => {
      if (msg.params.type === "error") {
        const text = (msg.params.args ?? [])
          .map((a) => a.value ?? a.description ?? "")
          .join(" ");
        if (state.offline && text.includes("ERR_INTERNET_DISCONNECTED")) {
          return;
        }
        state.consoleErrors.push(text);
      }
    });

    cdp.on("Runtime.exceptionThrown", (msg) => {
      const desc =
        msg.params.exceptionDetails?.exception?.description ??
        msg.params.exceptionDetails?.text ??
        "Uncaught exception";
      state.pageErrors.push(desc);
    });

    cdp.on("Network.responseReceived", (msg) => {
      const res = msg.params.response;
      if (res.status >= 400) {
        state.failedHttpRequests.push(`${res.status} ${res.url}`);
      }
    });

    const { targetInfos } = await cdp.send("Target.getTargets");
    const pageTarget = targetInfos.find((t) => t.type === "page");
    const { sessionId } = await cdp.send("Target.attachToTarget", {
      targetId: pageTarget.targetId,
      flatten: true
    });
    const page = new PageDriver(cdp, sessionId, state);
    await page.init();

    // -----------------------------------------------------------------------
    // 1. Hub & Voting (375x812 Mobile + 1280x800 Desktop)
    // -----------------------------------------------------------------------
    console.log("E2E [1/7] Hub & 1-click voting across mobile & desktop...");
    await page.setViewport(375, 812);
    await page.navigate("/");
    await page.waitForSelector('[data-testid="hub-page"]');
    await page.assertNoOverflow("Hub (375x812)");

    const initialVotes = await page.eval(
      "document.querySelector('[data-testid=\"vote-count-boudhanath\"]')?.innerText"
    );
    assert.ok(initialVotes?.includes("142"), `Expected 142 votes, got ${initialVotes}`);

    await page.click('[data-testid="vote-btn-boudhanath"]');
    await waitFor(
      async () => {
        const txt = await page.eval(
          "document.querySelector('[data-testid=\"vote-count-boudhanath\"]')?.innerText"
        );
        return txt && txt.includes("143");
      },
      5000,
      "boudhanath vote increment"
    );

    await page.reload();
    await page.waitForSelector('[data-testid="vote-count-boudhanath"]');
    const persistedVotes = await page.eval(
      "document.querySelector('[data-testid=\"vote-count-boudhanath\"]')?.innerText"
    );
    assert.ok(
      persistedVotes?.includes("143"),
      `Expected vote 143 to persist on reload, got ${persistedVotes}`
    );

    // Desktop viewport check on Hub
    await page.setViewport(1280, 800);
    await page.assertNoOverflow("Hub (1280x800)");

    // Click Pashupati CTA -> /pashupati
    await page.click('[data-testid="launch-pashupati-cta"]');
    await page.waitForSelector('[data-testid="heritage-map"]');
    await page.assertNoOverflow("SiteWalk (1280x800)");

    // -----------------------------------------------------------------------
    // 2. 2.5D Map, Etiquette Drawer & Worship/Sightseeing Toggle
    // -----------------------------------------------------------------------
    console.log("E2E [2/7] 2.5D map tiles, etiquette drawer, mode toggle & inspector...");
    await page.setViewport(375, 812);
    await page.navigate("/pashupati?ref=hotel-thamel");
    await page.waitForSelector('[data-testid="heritage-map"]');
    await page.assertNoOverflow("SiteWalk (375x812)");

    // Verify primary touch targets >= 44px on mobile
    const touchTargetOk = await page.eval(`(() => {
      const ids = ['map-zoom-in', 'map-zoom-out', 'audio-play-pause', 'audio-next'];
      return ids.every((id) => {
        const r = document.querySelector('[data-testid="' + id + '"]').getBoundingClientRect();
        return r.width >= 44 && r.height >= 44;
      });
    })()`);
    assert.equal(touchTargetOk, true, "Primary controls must be >= 44x44px on mobile");

    // Wait for map tiles to load with naturalWidth > 0
    await waitFor(
      () =>
        page.eval(`(() => {
          const imgs = Array.from(document.querySelectorAll('img[src*="/map-tiles/"]'));
          return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
        })()`),
      8000,
      "map tiles naturalWidth > 0"
    );

    // Zoom in, pan, zoom out, reset view
    await page.click('[data-testid="map-zoom-in"]');
    await page.drag(200, 340, 140, 290);
    await page.click('[data-testid="map-zoom-out"]');
    await page.click('[data-testid="map-reset-view"]');

    // Non-Hindu restricted zone badge visible
    const badgeText = await page.eval(
      "document.querySelector('[data-testid=\"restricted-zone-badge\"]')?.innerText"
    );
    assert.ok(badgeText?.includes("Hindus Only"), `Expected Hindus Only badge, got ${badgeText}`);

    // Etiquette & Aarati Drawer
    await page.click('[data-testid="etiquette-btn"]');
    await page.waitForSelector('[data-testid="etiquette-modal"]');
    const etiquetteText = await page.eval(
      "document.querySelector('[data-testid=\"etiquette-modal\"]')?.innerText"
    );
    assert.ok(etiquetteText?.includes("Sandhya Aarati"));
    assert.ok(etiquetteText?.includes("leather"));
    await page.click('[data-testid="close-etiquette-modal"]');

    // Sightseeing vs Worship toggle
    const sightseeingSummary = await page.eval(
      "document.querySelector('[data-testid=\"route-summary\"]')?.innerText"
    );
    assert.ok(sightseeingSummary?.includes("10 stops"));
    const stop2InSightseeing = await page.eval(
      "Boolean(document.querySelector('[data-testid=\"stop-pin-stop-02\"]'))"
    );
    assert.equal(stop2InSightseeing, false);

    await page.click('[data-testid="mode-btn-worship"]');
    const worshipSummary = await page.eval(
      "document.querySelector('[data-testid=\"route-summary\"]')?.innerText"
    );
    assert.ok(worshipSummary?.includes("9 stops"));
    await page.waitForSelector('[data-testid="stop-pin-stop-02"]');

    await page.click('[data-testid="mode-btn-sightseeing"]');

    // Tap Stop #1 pin -> Stop Inspector
    await page.clickMapPin('[data-testid="stop-pin-stop-01"]');
    await page.waitForSelector('[data-testid="stop-inspector"]');
    const inspectorText = await page.eval(
      "document.querySelector('[data-testid=\"stop-inspector\"]')?.innerText"
    );
    assert.ok(inspectorText?.includes("West Gate"));
    assert.ok(inspectorText?.includes("Etiquette Note"));
    await page.assertNoOverflow("SiteWalk with StopInspector (375x812)");
    await page.click('[data-testid="close-inspector"]');

    // -----------------------------------------------------------------------
    // 3. Amenities & Partner Layer
    // -----------------------------------------------------------------------
    console.log("E2E [3/7] Amenities & Recommended Local Partner Spots...");
    for (const cat of [
      "restroom",
      "shoe_stand",
      "water",
      "aarati_viewpoint",
      "partner_spot"
    ]) {
      await page.click(`[data-testid="amenity-chip-${cat}"]`);
    }
    await page.waitForSelector('[data-testid="amenity-pin-amenity-partner-chiya"]');
    await page.clickMapPin('[data-testid="amenity-pin-amenity-partner-chiya"]');
    await page.waitForSelector('[data-testid="stop-inspector"]');
    const partnerText = await page.eval(
      "document.querySelector('[data-testid=\"stop-inspector\"]')?.innerText"
    );
    assert.ok(partnerText?.includes("Recommended"));
    assert.ok(partnerText?.includes("Bagmati Rooftop Chiya"));
    await page.click('[data-testid="close-inspector"]');

    // -----------------------------------------------------------------------
    // 4. Eyes-Up Audio Player, Paywall, Affiliate Ref & Magic Link
    // -----------------------------------------------------------------------
    console.log("E2E [4/7] Audio playback, Media Session, Paywall, Ref & Magic Link...");
    const storedRef = await page.eval(
      "window.localStorage.getItem('nepal_walk_affiliate_ref')"
    );
    assert.equal(storedRef, "hotel-thamel");

    // Play Stop #1
    await page.click('[data-testid="audio-play-pause"]');
    await waitFor(
      () =>
        page.eval(
          "navigator.mediaSession && navigator.mediaSession.metadata && navigator.mediaSession.metadata.title.includes('West Gate')"
        ),
      5000,
      "Media Session metadata"
    );
    await waitFor(
      () =>
        page.eval(
          "document.querySelector('[data-testid=\"audio-play-pause\"]')?.getAttribute('aria-label') === 'Pause audio'"
        ),
      5000,
      "Stop #1 audio playing state"
    );

    // Seek forward +15s and check time advances
    await page.click('[data-testid="audio-fwd-15"]');
    const timeText = await page.eval(
      "document.querySelector('[data-testid=\"audio-time\"]')?.innerText"
    );
    assert.ok(timeText && !timeText.startsWith("0:00 /"), `Expected seeked time, got ${timeText}`);

    // Click Next stop -> Stop #4 is locked -> Paywall opens
    await page.click('[data-testid="audio-next"]');
    await page.waitForSelector('[data-testid="paywall-modal"]');

    // Complete sandbox checkout with email
    await page.type('[data-testid="paywall-email"]', "traveler-e2e@example.com");
    await page.click('[data-testid="paywall-checkout-btn"]');

    await page.waitForSelector('[data-testid="unlock-toast"]');
    const magicLink = await page.eval(
      "document.querySelector('[data-testid=\"magic-link-value\"]')?.innerText"
    );
    assert.ok(
      magicLink && magicLink.includes("/pashupati?token="),
      `Expected magic link, got ${magicLink}`
    );
    await page.click('[data-testid="unlock-toast"] button[aria-label="Dismiss unlock message"]');

    // Reload and verify Stops #2-#12 remain unlocked
    await page.reload();
    await page.waitForSelector('[data-testid="stop-pin-stop-04"]');
    await page.clickMapPin('[data-testid="stop-pin-stop-04"]');
    await page.waitForSelector('[data-testid="stop-inspector"]');
    const unlockedBadge = await page.eval(
      "document.querySelector('[data-testid=\"stop-inspector\"]')?.innerText"
    );
    assert.ok(unlockedBadge?.includes("Unlocked"), "Stop #4 should be Unlocked after reload");
    await page.click('[data-testid="close-inspector"]');

    // Test Magic Link in a fresh isolated BrowserContext
    const { browserContextId } = await cdp.send("Target.createBrowserContext");
    const { targetId: freshTargetId } = await cdp.send("Target.createTarget", {
      url: "about:blank",
      browserContextId
    });
    const { sessionId: freshSessionId } = await cdp.send("Target.attachToTarget", {
      targetId: freshTargetId,
      flatten: true
    });
    const freshPage = new PageDriver(cdp, freshSessionId, state);
    await freshPage.init();
    await freshPage.setViewport(375, 812);
    await freshPage.navigate(magicLink);
    await freshPage.waitForSelector('[data-testid="unlock-toast"]');
    await freshPage.click('[data-testid="unlock-toast"] button[aria-label="Dismiss unlock message"]');
    await freshPage.clickMapPin('[data-testid="stop-pin-stop-04"]');
    await freshPage.waitForSelector('[data-testid="stop-inspector"]');
    const freshUnlocked = await freshPage.eval(
      "document.querySelector('[data-testid=\"stop-inspector\"]')?.innerText"
    );
    assert.ok(freshUnlocked?.includes("Unlocked"), "Magic Link must unlock in fresh browser context");
    await cdp.send("Target.disposeBrowserContext", { browserContextId });

    // -----------------------------------------------------------------------
    // 5. Geolocation & Away Mode
    // -----------------------------------------------------------------------
    console.log("E2E [5/7] Geolocation Away Mode vs in-bounds blue dot...");
    // 5a. Denied / ungranted geolocation enters Away Mode cleanly
    await page.click('[data-testid="map-locate-me"]');
    await page.waitForSelector('[data-testid="geo-away-banner"]');

    // 5b. Distant coordinates (Bhaktapur, outside Pashupati bounds) in isolated context -> Away Mode
    {
      const { browserContextId: geoCtxId } = await cdp.send("Target.createBrowserContext");
      const { targetId: geoTargetId } = await cdp.send("Target.createTarget", {
        url: "about:blank",
        browserContextId: geoCtxId
      });
      const { sessionId: geoSessionId } = await cdp.send("Target.attachToTarget", {
        targetId: geoTargetId,
        flatten: true
      });
      await cdp.send("Browser.grantPermissions", {
        origin: ORIGIN,
        permissions: ["geolocation"],
        browserContextId: geoCtxId
      });
      await cdp.send(
        "Emulation.setGeolocationOverride",
        { latitude: 27.672, longitude: 85.428, accuracy: 20 },
        geoSessionId
      );
      const geoPage = new PageDriver(cdp, geoSessionId, state);
      await geoPage.init();
      await geoPage.setViewport(375, 812);
      await geoPage.navigate("/pashupati");
      await geoPage.waitForSelector('[data-testid="geo-away-banner"]');
      const awayText = await geoPage.eval(
        "document.querySelector('[data-testid=\"geo-away-banner\"]')?.innerText"
      );
      assert.ok(awayText?.includes("Away Mode"), `Expected Away Mode banner, got ${awayText}`);
      await cdp.send("Target.disposeBrowserContext", { browserContextId: geoCtxId });
    }

    // 5c. In-bounds location (Pashupatinath inner courtyard / West Gate) -> blue location dot
    await cdp.send("Browser.grantPermissions", {
      origin: ORIGIN,
      permissions: ["geolocation"]
    });
    await cdp.send(
      "Emulation.setGeolocationOverride",
      { latitude: 27.7104, longitude: 85.3487, accuracy: 10 },
      sessionId
    );
    await page.click('[data-testid="map-locate-me"]');
    await page.waitForSelector('[data-testid="user-location-dot"]');

    // -----------------------------------------------------------------------
    // 6. Offline PWA Caching & Service Worker Offline Reload
    // -----------------------------------------------------------------------
    console.log("E2E [6/7] Offline PWA caching (<15 MB), SW activation & offline playback...");
    // Ensure SW is registered and active
    await waitFor(
      () =>
        page.eval(`(async () => {
          if (!navigator.serviceWorker) return false;
          const reg = await navigator.serviceWorker.getRegistration();
          return Boolean(reg && (reg.active || navigator.serviceWorker.controller));
        })()`),
      8000,
      "Service Worker registration"
    );

    await page.click('[data-testid="offline-btn"]');
    await waitFor(
      () =>
        page.eval(
          "document.querySelector('[data-testid=\"offline-btn\"]')?.innerText.includes('Offline Ready')"
        ),
      15000,
      "Offline Ready button"
    );

    const offlineMeta = await page.eval(
      "JSON.parse(window.localStorage.getItem('nepal_walk_offline:pashupati') || 'null')"
    );
    assert.ok(offlineMeta && offlineMeta.offlineEnabled === true);
    assert.equal(offlineMeta.includesPaidAudio, true);
    assert.ok(
      offlineMeta.totalBytes > 0 && offlineMeta.totalBytes < 15 * 1024 * 1024,
      `Offline bundle must be < 15 MB, got ${offlineMeta.totalBytes} bytes`
    );

    // Simulate offline mode (network errors for any uncached request + browser offline event)
    state.offline = true;
    await cdp.send(
      "Network.emulateNetworkConditions",
      { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 },
      sessionId
    );
    await page.reload();
    await page.waitForSelector('[data-testid="heritage-map"]');
    await page.waitForSelector('[data-testid="offline-banner"]');
    await waitFor(
      () =>
        page.eval(`(() => {
          const imgs = Array.from(document.querySelectorAll('img[src*="/map-tiles/"]'));
          return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
        })()`),
      8000,
      "offline cached map tiles"
    );

    // Play Stop #1 audio completely offline via SW Range-206 cache
    await page.clickMapPin('[data-testid="stop-pin-stop-01"]');
    await page.waitForSelector('[data-testid="stop-inspector"]');
    await page.click('[data-testid="audio-play-pause"]');
    await waitFor(
      () =>
        page.eval(
          "document.querySelector('[data-testid=\"audio-play-pause\"]')?.getAttribute('aria-label') === 'Pause audio'"
        ),
      5000,
      "Stop #1 audio playing offline"
    );

    // Restore online mode for SEO travel guides
    state.offline = false;
    await cdp.send(
      "Network.emulateNetworkConditions",
      { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 },
      sessionId
    );

    // -----------------------------------------------------------------------
    // 7. 3 SEO Travel Guides (375x812 & 1280x800)
    // -----------------------------------------------------------------------
    console.log("E2E [7/7] Verifying 3 SEO travel guide routes...");
    const guideSlugs = [
      "pashupatinath-walking-tour",
      "pashupatinath-rules-etiquette",
      "sandhya-aarati-timings"
    ];
    for (const slug of guideSlugs) {
      await page.setViewport(375, 812);
      await page.navigate(`/guides/${slug}`);
      await page.waitForSelector(`[data-testid="guide-article-${slug}"]`);
      await page.assertNoOverflow(`Guide ${slug} (375x812)`);

      await page.setViewport(1280, 800);
      await page.assertNoOverflow(`Guide ${slug} (1280x800)`);
    }

    // Verify CTA from guide navigates back into /pashupati
    await page.click('[data-testid="guide-open-pashupati-cta"]');
    await page.waitForSelector('[data-testid="heritage-map"]');

    assert.equal(
      state.consoleErrors.length,
      0,
      `Uncaught console errors: ${state.consoleErrors.join(" | ")}`
    );
    assert.equal(
      state.pageErrors.length,
      0,
      `Uncaught page errors: ${state.pageErrors.join(" | ")}`
    );
    assert.equal(
      state.failedHttpRequests.length,
      0,
      `404/5xx network errors: ${state.failedHttpRequests.join(" | ")}`
    );
    assert.ok(state.tileRequests > 0, "Expected map tile requests to be exercised");

    console.log("PASS: All 7 E2E acceptance suites passed with 0 errors and 0 overflow.");
  } finally {
    cdp.close();
  }
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
