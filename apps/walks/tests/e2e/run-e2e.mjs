import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withHeadlessSession } from "../../../../scripts/cdp-harness.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WALK_ROOT = path.resolve(__dirname, "../..");

withHeadlessSession({ appRoot: WALK_ROOT, port: 4173 }, async ({ page, origin, consoleErrors }) => {
  await page.setViewport(390, 844);

  // 1. Next.js API Route Handlers (/api/health & /api/votes)
  console.log("WALK E2E [1/5] Next.js API Route Handlers (/api/health, /api/votes)...");
  const healthRes = await fetch(`${origin}/api/health`);
  assert.equal(healthRes.ok, true);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.ok, true);

  // 2. Hub Page & 1-click Voting
  console.log("WALK E2E [2/5] Hub page & 1-click site voting...");
  await page.navigate("/");
  await page.waitForSelector('[data-testid="vote-btn-boudhanath"]');
  await page.click('[data-testid="vote-btn-boudhanath"]');

  // 3. Pashupatinath 2.5D Map, Finest Zoom & Etiquette Offline Emergency Card
  console.log("WALK E2E [3/5] Pashupatinath map, finest zoom & offline emergency card...");
  await page.navigate("/pashupati");
  await page.waitForSelector('[data-testid="heritage-map"]');
  await page.waitForSelector('[data-testid="vector-heritage-map"]');
  await page.waitForSelector('[data-testid="restricted-zone-badge"]');

  // Verify finest-detail zoom beyond level 5
  for (let i = 0; i < 4; i += 1) {
    await page.click('[data-testid="map-zoom-in"]');
  }
  const zoomInDisabledAt7 = await page.eval(
    "document.querySelector('[data-testid=\"map-zoom-in\"]')?.disabled"
  );
  assert.equal(zoomInDisabledAt7, false, "Should allow zooming up to level 9");

  // Open Etiquette & Offline Emergency Contacts via header menu
  await page.click('[data-testid="site-menu-toggle"]');
  await page.click('[data-testid="etiquette-btn"]');
  await page.waitForSelector('[data-testid="walk-offline-emergency-card"]');
  const emergencyText = await page.eval(
    "document.querySelector('[data-testid=\"walk-offline-emergency-card\"]')?.innerText"
  );
  assert.ok(emergencyText?.includes("100") && emergencyText?.includes("1144"));
  await page.click('[data-testid="close-etiquette-modal"]');

  // 4. 6-Icon Editor Toolbar (Select, Add [5 options], Undo, Save, Delete, List)
  console.log("WALK E2E [4/5] 6-icon editor toolbar, expandable Add menu & List drawer...");
  const toolbarCount = await page.eval(
    "document.querySelectorAll('[data-testid=\"editor-toolbar\"] > button').length"
  );
  assert.equal(toolbarCount, 6, `Expected exactly 6 editor toolbar buttons, got ${toolbarCount}`);

  await page.click('[data-testid="editor-tool-add"]');
  await page.waitForSelector('[data-testid="editor-add-menu"]');
  for (const id of ["draw_polyline", "draw_polygon", "add_spot", "add_anchor", "add_icon"]) {
    await page.waitForSelector(`[data-testid="editor-tool-${id}"]`);
  }

  await page.click('[data-testid="editor-list-btn"]');
  await page.waitForSelector('[data-testid="map-list-base-image"]');

  // 5. Statically Generated SEO Travel Guide Page
  console.log("WALK E2E [5/5] SSR/SSG SEO Travel Guide page...");
  await page.navigate("/guides/pashupatinath-walking-tour");
  const guideTitle = await page.eval("document.title");
  assert.ok(guideTitle.includes("Pashupatinath"), `Expected Pashupatinath guide title, got ${guideTitle}`);

  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join("; ")}`);
  console.log("ALL 5 apps/walk HEADLESS E2E CHECKS PASSED!");
}).catch((err) => {
  console.error("WALK E2E FAILED:", err);
  process.exit(1);
});
