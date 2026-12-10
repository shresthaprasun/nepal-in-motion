import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withHeadlessSession } from "../../../../scripts/cdp-harness.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, "../..");

withHeadlessSession({ appRoot: WEB_ROOT, port: 4174 }, async ({ page, origin, consoleErrors }) => {
  await page.setViewport(1280, 800);

  // 1. Discovery Portal, Geofence Alert & Bilingual Toggle
  console.log("WEB E2E [1/5] Discovery Portal, geofence banner & bilingual EN/NE toggle...");
  await page.navigate("/");
  const initialCards = await page.eval(
    "document.querySelectorAll('[data-testid^=\"event-card-\"]').length"
  );
  assert.equal(initialCards, 5, `Expected 5 seeded event cards, got ${initialCards}`);
  await page.waitForSelector('[data-testid="geofence-alert-geo-rasuwa-01"]');

  await page.clickButtonByText("नेपाली");
  const nepaliBody = await page.eval("document.body.innerText");
  assert.ok(nepaliBody.includes("पशुपतिनाथ"), "Expected Nepali event title");
  await page.clickButtonByText("English");

  // 2. FCFS Booking, Payment Gateways & Offline QR Pass + Emergency Card
  console.log("WEB E2E [2/5] FCFS booking, payment gateways & Offline QR Pass...");
  await page.click('[data-testid="book-event-evt-pashupati-aarati"]');
  const checkoutText = await page.eval("document.querySelector('[role=\"dialog\"]')?.innerText");
  for (const gw of ["eSewa Wallet", "Khalti Wallet", "ConnectIPS Bank", "Stripe Card"]) {
    assert.ok(checkoutText?.includes(gw), `Expected gateway ${gw}`);
  }
  await page.clickButtonByText("Khalti Wallet");
  await page.clickButtonByText("Confirm & Generate Offline QR Pass");
  const passText = await page.eval("document.querySelector('[role=\"dialog\"]')?.innerText");
  assert.ok(passText?.includes("Cryptographic Offline Pass ID: NI-"));
  assert.ok(passText?.includes("100") && passText?.includes("1144"));
  await page.clickButtonByText("Done");

  const updatedCardText = await page.eval(
    "document.querySelector('[data-testid=\"event-card-evt-pashupati-aarati\"]')?.innerText"
  );
  assert.ok(updatedCardText?.includes("2 / 16 seats left"));

  // 3. High-Risk Event Mandatory Emergency Contact
  console.log("WEB E2E [3/5] High-risk trekking mandatory emergency contact enforcement...");
  await page.click('[data-testid="book-event-evt-langtang-trek-guide"]');
  const disabledBefore = await page.eval(
    "Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Confirm & Generate Offline QR Pass'))?.disabled"
  );
  assert.equal(disabledBefore, true);
  await page.fillInputByPlaceholder("Contact full name", "Asha Shrestha");
  await page.fillInputByPlaceholder("+977-98XXXXXXXX", "+977-9841223344");
  await page.clickButtonByText("Confirm & Generate Offline QR Pass");
  const trekPass = await page.eval("document.querySelector('[role=\"dialog\"]')?.innerText");
  assert.ok(trekPass?.includes("Asha Shrestha"));
  await page.clickButtonByText("Done");

  // 4. Host Onboarding (KYC/KYB) & New Experience Publishing
  console.log("WEB E2E [4/5] Host KYC submission & new experience publishing...");
  await page.clickButtonByText("Host Portal");
  await page.fillInputByPlaceholder("Patan Metalcraft Guild", "Patan Craft Guild");
  await page.fillInputByPlaceholder("9-digit PAN", "601234567");
  await page.clickButtonByText("Submit for Admin KYC Review");
  await page.fillInputByPlaceholder("Bungamati Woodcarving Afternoon", "Bungamati Carving Demo");
  await page.fillInputByPlaceholder("Rato Machhindranath Courtyard", "Bungamati Square");
  await page.clickButtonByText("Publish to Discovery Portal");

  // 5. Admin KYC Approval, Geofence Broadcast & Server API Persistence
  console.log("WEB E2E [5/5] Admin KYC approval, geofence broadcast & API persistence...");
  await page.clickButtonByText("Admin KYC & Safety");
  await page.clickButtonByText("Approve & Issue Badge");
  await page.fillInputByPlaceholder("Bagmati Monsoon Water Rise", "Bagmati Monsoon Flood Alert");
  await page.fillInputByPlaceholder("Safety protocol / cancellation advisory", "Avoid lower ghat steps.");
  await page.clickButtonByText("Broadcast Geofenced Alert");

  // Verify persistence via Next.js /api/platform Route Handler + reload
  const apiRes = await fetch(`${origin}/api/platform`);
  assert.equal(apiRes.ok, true);
  const snapshot = await apiRes.json();
  assert.ok(snapshot.events.some((e) => e.title.en === "Bungamati Carving Demo"));
  assert.ok(snapshot.alerts.some((a) => a.title.en === "Bagmati Monsoon Flood Alert"));

  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join("; ")}`);
  console.log("ALL 5 apps/web HEADLESS E2E CHECKS PASSED!");
}).catch((err) => {
  console.error("WEB E2E FAILED:", err);
  process.exit(1);
});
