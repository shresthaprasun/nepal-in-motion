import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function waitFor(fn, timeoutMs = 10000, label = "condition") {
  const start = Date.now();
  let lastErr;
  while (Date.now() - start < timeoutMs) {
    try {
      const val = await fn();
      if (val) return val;
    } catch (err) {
      lastErr = err;
    }
    await sleep(50);
  }
  throw new Error(
    `Timed out waiting for ${label} after ${timeoutMs}ms${lastErr ? `: ${lastErr.message}` : ""}`
  );
}

export function findHeadlessShell() {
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
  throw new Error(
    "Could not find headless_shell binary in ~/Library/Caches/ms-playwright"
  );
}

export function startNextServer({ appRoot, port, origin }) {
  assert.ok(
    fs.existsSync(path.join(appRoot, ".next", "BUILD_ID")),
    `${appRoot}/.next not found. Run \`pnpm build\` first.`
  );

  const nextBin = path.join(appRoot, "node_modules", ".bin", "next");
  const proc = spawn(nextBin, ["start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: appRoot,
    stdio: ["ignore", "pipe", "pipe"]
  });

  return waitFor(
    async () => {
      try {
        const res = await fetch(origin);
        return res.ok;
      } catch {
        return false;
      }
    },
    15000,
    `Next.js server at ${origin}`
  ).then(() => ({
    close() {
      try {
        proc.kill("SIGKILL");
      } catch {
        // ignore
      }
    }
  }));
}

export class PipeCDPClient {
  constructor(browserPath) {
    this.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "ni-cdp-e2e-"));
    this.proc = spawn(
      browserPath,
      [
        "--remote-debugging-pipe",
        "--headless",
        "--disable-gpu",
        "--no-sandbox",
        `--user-data-dir=${this.userDataDir}`,
        "about:blank"
      ],
      { stdio: ["ignore", "pipe", "pipe", "pipe", "pipe"] }
    );
    this.cdpOut = this.proc.stdio[3];
    this.cdpIn = this.proc.stdio[4];
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.buf = Buffer.alloc(0);

    this.cdpIn.on("data", (chunk) => {
      this.buf = Buffer.concat([this.buf, chunk]);
      while (true) {
        const idx = this.buf.indexOf(0);
        if (idx === -1) break;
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
    this.cdpOut.write(`${JSON.stringify(payload)}\0`);
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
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

export class PageDriver {
  constructor(cdp, sessionId, origin) {
    this.cdp = cdp;
    this.sessionId = sessionId;
    this.origin = origin;
  }

  async init() {
    await this.cdp.send("Page.enable", {}, this.sessionId);
    await this.cdp.send("Runtime.enable", {}, this.sessionId);
    await this.cdp.send("DOM.enable", {}, this.sessionId);
  }

  async setViewport(width, height) {
    await this.cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { width, height, deviceScaleFactor: 2, mobile: width < 768 },
      this.sessionId
    );
  }

  async navigate(urlPath) {
    const fullUrl = urlPath.startsWith("http")
      ? urlPath
      : `${this.origin}${urlPath}`;
    await this.cdp.send("Page.navigate", { url: fullUrl }, this.sessionId);
    await waitFor(
      () =>
        this.eval(
          "document.readyState === 'complete' && document.body && document.body.innerText.trim().length > 0"
        ),
      10000,
      `document ready (${urlPath})`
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
      throw new Error(
        res.exceptionDetails.exception?.description ??
          res.exceptionDetails.text ??
          "Runtime evaluation error"
      );
    }
    return res.result?.value;
  }

  async waitForSelector(selector) {
    await waitFor(
      () =>
        this.eval(
          `Boolean(document.querySelector(${JSON.stringify(selector)}))`
        ),
      10000,
      `selector ${selector}`
    );
  }

  async click(selector) {
    await this.waitForSelector(selector);
    await this.eval(
      `document.querySelector(${JSON.stringify(selector)}).click()`
    );
    await sleep(80);
  }

  async clickButtonByText(text) {
    await waitFor(
      () =>
        this.eval(
          `Array.from(document.querySelectorAll('button')).some((b) => b.textContent.trim().includes(${JSON.stringify(text)}))`
        ),
      10000,
      `button "${text}"`
    );
    await this.eval(
      `(() => { const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim().includes(${JSON.stringify(text)})); btn.click(); })()`
    );
    await sleep(80);
  }

  async fillInputByPlaceholder(placeholderSubstr, value) {
    await this.eval(
      `(() => {
        const el = Array.from(document.querySelectorAll('input, textarea')).find((n) => (n.placeholder || '').includes(${JSON.stringify(placeholderSubstr)}));
        if (!el) throw new Error('Input not found: ' + ${JSON.stringify(placeholderSubstr)});
        const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      })()`
    );
    await sleep(50);
  }
}

export async function withHeadlessSession({ appRoot, port }, fn) {
  const origin = `http://127.0.0.1:${port}`;
  const server = await startNextServer({ appRoot, port, origin });
  const cdp = new PipeCDPClient(findHeadlessShell());
  const consoleErrors = [];

  try {
    const { targetId } = await cdp.send("Target.createTarget", {
      url: "about:blank"
    });
    const { sessionId } = await cdp.send("Target.attachToTarget", {
      targetId,
      flatten: true
    });

    cdp.on("Runtime.exceptionThrown", (msg) => {
      consoleErrors.push(
        msg.params?.exceptionDetails?.exception?.description ??
          msg.params?.exceptionDetails?.text ??
          "Unknown exception"
      );
    });
    cdp.on("Runtime.consoleAPICalled", (msg) => {
      if (msg.params?.type === "error") {
        consoleErrors.push(
          (msg.params.args ?? []).map((a) => a.value ?? a.description).join(" ")
        );
      }
    });

    const page = new PageDriver(cdp, sessionId, origin);
    await page.init();
    await fn({ page, origin, consoleErrors });
  } finally {
    cdp.close();
    server.close();
  }
}
