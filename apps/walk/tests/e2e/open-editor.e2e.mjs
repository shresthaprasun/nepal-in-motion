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

function findHeadlessShell() {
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
  if (path.extname(decoded)) {
    return null;
  }
  const fallback = path.join(DIST_DIR, "index.html");
  return fs.existsSync(fallback) ? fallback : null;
}

class CdpClient {
  constructor(binPath) {
    this.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "nepal-walk-editor-e2e-"));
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
    `Timed out waiting for ${label} after ${timeoutMs}ms${lastErr ? `: ${lastErr.message}` : ""}`
  );
}

async function run() {
  assert.ok(fs.existsSync(DIST_DIR), "dist/ missing — run pnpm build first");
  resetInMemoryStateForTests();

  const cdp = new CdpClient(findHeadlessShell());
  const consoleErrors = [];
  const pageErrors = [];
  const failedHttpRequests = [];

  try {
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", {
      targetId,
      flatten: true
    });

    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Network.enable", {}, sessionId);
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: `${ORIGIN}/*` }] }, sessionId);

    const evalJs = async (expr) => {
      const res = await cdp.send(
        "Runtime.evaluate",
        {
          expression: `(() => { return (${expr}); })()`,
          awaitPromise: true,
          returnByValue: true
        },
        sessionId
      );
      if (res.exceptionDetails) {
        throw new Error(
          `Runtime exception: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`
        );
      }
      return res.result?.value;
    };

    const waitForSelector = (selector, timeoutMs = 10000) =>
      waitFor(
        () => evalJs(`Boolean(document.querySelector(${JSON.stringify(selector)}))`),
        timeoutMs,
        `selector ${selector}`
      );

    const click = async (selector) => {
      await waitForSelector(selector);
      await evalJs(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) throw new Error('Missing ${selector}');
        el.scrollIntoView({ block: 'center', inline: 'center' });
        el.click();
        return true;
      })()`);
      await sleep(120);
    };

    const fillInput = async (selector, value) => {
      await waitForSelector(selector);
      await evalJs(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        const proto = Object.getPrototypeOf(el);
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        setter.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()`);
      await sleep(80);
    };

    const navigate = async (urlPath) => {
      const fullUrl = urlPath.startsWith("http") ? urlPath : `${ORIGIN}${urlPath}`;
      await cdp.send("Page.navigate", { url: fullUrl }, sessionId);
      await waitFor(
        () =>
          evalJs(
            "document.readyState === 'complete' && document.body && document.body.innerText.trim().length > 0"
          ),
        10000,
        `page ready (${urlPath})`
      );
      await sleep(150);
    };

    cdp.on("Runtime.exceptionThrown", (msg) => {
      pageErrors.push(msg.params.exceptionDetails?.text || "Runtime exception");
    });

    cdp.on("Runtime.consoleAPICalled", (msg) => {
      if (msg.params.type === "error") {
        consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
      }
    });

    cdp.on("Fetch.requestPaused", async (msg) => {
      const { requestId, request } = msg.params;
      try {
        const url = new URL(request.url);
        if (url.pathname.startsWith("/api/")) {
          const apiReq = new Request(request.url, {
            method: request.method,
            headers: request.headers,
            body: request.postData
          });
          const apiRes = await handleApiRequest(apiReq, {
            ENTITLEMENT_SECRET: "e2e-test-secret-32-chars-minimum!",
            REQUIRE_EDITOR_AUTH: "true"
          });
          const buf = Buffer.from(await apiRes.arrayBuffer());
          const headers = [];
          apiRes.headers.forEach((value, name) => headers.push({ name, value }));
          if (apiRes.status >= 400) {
            failedHttpRequests.push(`${apiRes.status} ${request.method} ${url.pathname}`);
          }
          await cdp.send(
            "Fetch.fulfillRequest",
            {
              requestId,
              responseCode: apiRes.status,
              responseHeaders: headers,
              body: buf.toString("base64")
            },
            sessionId
          );
          return;
        }

        const filePath = resolveStaticFile(url.pathname);
        if (!filePath) {
          failedHttpRequests.push(`404 ${url.pathname}`);
          await cdp.send(
            "Fetch.fulfillRequest",
            {
              requestId,
              responseCode: 404,
              responseHeaders: [{ name: "Content-Type", value: "text/plain" }],
              body: Buffer.from("Not Found").toString("base64")
            },
            sessionId
          );
          return;
        }

        const body = fs.readFileSync(filePath);
        await cdp.send(
          "Fetch.fulfillRequest",
          {
            requestId,
            responseCode: 200,
            responseHeaders: [
              { name: "Content-Type", value: getMimeType(filePath) },
              { name: "Cache-Control", value: "no-store" }
            ],
            body: body.toString("base64")
          },
          sessionId
        );
      } catch (err) {
        failedHttpRequests.push(`FETCH_ERR ${request.url}: ${err.message}`);
        await cdp.send("Fetch.failRequest", { requestId, errorReason: "Failed" }, sessionId);
      }
    });

    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false },
      sessionId
    );

    // 1. Hub -> Edit button without any authorization
    console.log("E2E [1/6] Hub -> click Edit on Pashupatinath without auth...");
    await navigate("/");
    await waitForSelector('[data-testid="hub-page"]');
    const storedCapBefore = await evalJs(
      "window.localStorage.getItem('nepal_walk_editor_capability_v1')"
    );
    assert.equal(storedCapBefore, null, "Expected no stored editor capability");

    await click('[data-testid="edit-site-pashupati"]');
    await waitForSelector('[data-testid="editor-toolbar"]');
    await waitForSelector('[data-testid="editor-done-btn"]');
    const urlAfterHubEdit = await evalJs("window.location.pathname + window.location.search");
    assert.equal(urlAfterHubEdit, "/pashupati?edit=1");

    // 2. Verify left-side floating rail position & toggle Edit Mode off/on
    console.log("E2E [2/6] Verify left-side floating edit rail & toggle Editor Mode...");
    const railRect = await evalJs(
      "(() => { const r = document.querySelector('[data-testid=\"editor-toolbar\"]').getBoundingClientRect(); return { left: r.left, width: r.width }; })()"
    );
    assert.ok(railRect.left <= 20, `Expected editor rail on left side, got left=${railRect.left}`);
    assert.ok(railRect.width <= 72, `Expected vertical icon rail, got width=${railRect.width}`);

    await click('[data-testid="editor-done-btn"]');
    await waitFor(
      () =>
        evalJs(
          "document.querySelector('[data-testid=\"editor-toolbar\"]')?.getAttribute('data-editor-active') === 'false'"
        ),
      5000,
      "editor mode inactive"
    );
    await waitForSelector('[data-testid="editor-enter-btn"]');
    // Clicking any left-side edit tool automatically enters Editor Mode
    await click('[data-testid="editor-tool-select"]');
    await waitFor(
      () =>
        evalJs(
          "document.querySelector('[data-testid=\"editor-toolbar\"]')?.getAttribute('data-editor-active') === 'true'"
        ),
      5000,
      "editor mode active from left rail"
    );

    // 3. Add a new map stop and verify persistence across reload
    console.log("E2E [3/6] Add a stop on the map and verify localStorage persistence...");
    const initialStopCount = await evalJs(
      "document.querySelectorAll('[data-testid^=\"stop-pin-\"]').length"
    );
    await click('[data-testid="editor-tool-add_spot"]');
    // Click near center of the heritage map canvas
    const mapRect = await evalJs(`(() => {
      const r = document.querySelector('[data-testid="heritage-map"]').getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.55 };
    })()`);
    await cdp.send(
      "Input.dispatchMouseEvent",
      { type: "mousePressed", x: mapRect.x, y: mapRect.y, button: "left", clickCount: 1 },
      sessionId
    );
    await cdp.send(
      "Input.dispatchMouseEvent",
      { type: "mouseReleased", x: mapRect.x, y: mapRect.y, button: "left", clickCount: 1 },
      sessionId
    );

    await waitFor(
      async () => {
        const count = await evalJs(
          "document.querySelectorAll('[data-testid^=\"stop-pin-\"]').length"
        );
        return count === initialStopCount + 1;
      },
      5000,
      "new stop pin rendered"
    );

    const draftSaved = await evalJs(
      "Boolean(window.localStorage.getItem('nepal_walk_editor_v1:pashupati'))"
    );
    assert.equal(draftSaved, true, "Expected editor draft to be saved in localStorage");

    // Reload without ?edit=1 and verify the added stop persists
    await navigate("/pashupati");
    await waitForSelector('[data-testid="heritage-map"]');
    const reloadedStopCount = await evalJs(
      "document.querySelectorAll('[data-testid^=\"stop-pin-\"]').length"
    );
    assert.equal(reloadedStopCount, initialStopCount + 1, "Added stop should persist after reload");

    // 4. Studio modal: Share Edit Link has no admin key input / dev unlock and uses ?edit=1
    console.log("E2E [4/6] Studio modal Share Edit Link has no auth gates...");
    await click('[data-testid="editor-enter-btn"]');
    await waitForSelector('[data-testid="editor-studio-btn"]');
    await click('[data-testid="editor-studio-btn"]');
    await waitForSelector('[data-testid="studio-admin-modal"]');

    const hasAdminKeyInput = await evalJs(
      "Boolean(document.querySelector('[data-testid=\"studio-admin-key-input\"]'))"
    );
    const hasDevKeyBtn = await evalJs(
      "Boolean(document.querySelector('[data-testid=\"studio-use-dev-key\"]'))"
    );
    assert.equal(hasAdminKeyInput, false, "Super Admin Key input should be removed");
    assert.equal(hasDevKeyBtn, false, "Dev Unlock button should be removed");

    const shareUrlText = await evalJs(
      "document.querySelector('[data-testid=\"studio-generated-link-url\"]')?.innerText"
    );
    assert.equal(shareUrlText, `${ORIGIN}/pashupati?edit=1`);

    // 5. Studio modal: Create a brand-new site without authorization
    console.log("E2E [5/6] Create a new custom heritage site without authorization...");
    await click('[data-testid="studio-tab-new-site"]');
    await fillInput('[data-testid="new-site-name"]', "Swayambhu Open Test");
    await click('[data-testid="new-site-create-btn"]');
    await waitFor(
      () => evalJs("window.location.pathname === '/swayambhu-open-test'"),
      5000,
      "navigated to new site"
    );
    await waitForSelector('[data-testid="editor-toolbar"]');

    // 6. Live API endpoints accept unauthenticated requests even with REQUIRE_EDITOR_AUTH=true
    console.log("E2E [6/6] Verify /api/editor-link and /api/verify-editor-token without auth...");
    const apiResult = await evalJs(`(async () => {
      const linkRes = await fetch('/api/editor-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: 'pashupati' })
      });
      const linkJson = await linkRes.json();
      const verifyRes = await fetch('/api/verify-editor-token?siteId=pashupati');
      const verifyJson = await verifyRes.json();
      return {
        linkStatus: linkRes.status,
        shareUrl: linkJson.shareUrl,
        verifyStatus: verifyRes.status,
        verifyValid: verifyJson.valid
      };
    })()`);

    assert.equal(apiResult.linkStatus, 200);
    assert.equal(apiResult.shareUrl, `${ORIGIN}/pashupati?edit=1`);
    assert.equal(apiResult.verifyStatus, 200);
    assert.equal(apiResult.verifyValid, true);

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(" | ")}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(" | ")}`);
    assert.equal(
      failedHttpRequests.length,
      0,
      `Failed HTTP requests: ${failedHttpRequests.join(" | ")}`
    );

    console.log("PASS: All 6 open-editing E2E checks passed with 0 errors.");
  } finally {
    cdp.close();
  }
}

run().catch((err) => {
  console.error("OPEN EDITOR E2E FAILED:", err);
  process.exit(1);
});
