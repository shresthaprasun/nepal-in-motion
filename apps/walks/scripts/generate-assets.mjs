import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WALK_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(WALK_ROOT, "../..");
const RESOURCES_DIR = path.join(REPO_ROOT, "resources");
const OFFICIAL_2D_MAP_SOURCE = path.join(RESOURCES_DIR, "Pashupati-Area_DWG_page-0001-1.jpg");
const OFFICIAL_2D_SIZE = { width: 2000, height: 1414 };
const PUBLIC_DIR = path.join(WALK_ROOT, "public");
const ICONS_DIR = path.join(PUBLIC_DIR, "icons");
const SITE_ID = "pashupati";
const SITE_DIR = path.join(PUBLIC_DIR, "sites", SITE_ID);
const TILES_DIR = path.join(SITE_DIR, "map-tiles");
const AUDIO_DIR = path.join(SITE_DIR, "audio");

const MASTER_SIZE = 2048;
const TILE_SIZE = 256;
const MAX_ZOOM = 3; // z = 0, 1, 2, 3 => 1 + 4 + 16 + 64 = 85 tiles
const MAX_OFFLINE_BUNDLE_BYTES = 15 * 1024 * 1024; // 15 MB strict ceiling

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function buildFaviconSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#9E2A2B" />
      <stop offset="100%" stop-color="#5E1618" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F7D47A" />
      <stop offset="100%" stop-color="#C88B22" />
    </linearGradient>
  </defs>
  <rect x="24" y="24" width="464" height="464" rx="108" fill="url(#bgGrad)" />
  <rect x="40" y="40" width="432" height="432" rx="92" fill="none" stroke="#E8B856" stroke-opacity="0.35" stroke-width="6" />
  <!-- Acoustic heritage waves -->
  <path d="M 136 172 A 164 164 0 0 1 376 172" fill="none" stroke="#FAF3E3" stroke-opacity="0.32" stroke-width="14" stroke-linecap="round" />
  <path d="M 170 206 A 120 120 0 0 1 342 206" fill="none" stroke="#FAF3E3" stroke-opacity="0.55" stroke-width="14" stroke-linecap="round" />
  <!-- Golden Gajur Pinnacle -->
  <line x1="256" y1="116" x2="256" y2="162" stroke="url(#goldGrad)" stroke-width="12" stroke-linecap="round" />
  <circle cx="256" cy="116" r="10" fill="#F7D47A" />
  <!-- Upper Pagoda Tier -->
  <polygon points="256,156 174,218 338,218" fill="url(#goldGrad)" />
  <path d="M 164 218 Q 256 230 348 218" fill="none" stroke="#FAF3E3" stroke-width="6" stroke-linecap="round" />
  <!-- Upper Shrine Core -->
  <rect x="206" y="218" width="100" height="42" fill="#7A1E20" stroke="#E8B856" stroke-width="4" />
  <!-- Lower Pagoda Tier -->
  <polygon points="256,238 134,308 378,308" fill="url(#goldGrad)" />
  <path d="M 122 308 Q 256 322 390 308" fill="none" stroke="#FAF3E3" stroke-width="6" stroke-linecap="round" />
  <!-- Base & Sanctum Doors -->
  <rect x="172" y="308" width="168" height="72" rx="6" fill="#7A1E20" stroke="#E8B856" stroke-width="4" />
  <rect x="234" y="326" width="44" height="54" rx="22" fill="#F7D47A" />
  <!-- Stone Plinth -->
  <rect x="136" y="380" width="240" height="22" rx="6" fill="#EADCC1" />
  <rect x="116" y="402" width="280" height="18" rx="6" fill="#D5C19B" />
</svg>
`;
}

async function generateIcons() {
  ensureDir(ICONS_DIR);
  const svg = buildFaviconSvg();
  const faviconPath = path.join(ICONS_DIR, "favicon.svg");
  fs.writeFileSync(faviconPath, svg, "utf8");

  const svgBuf = Buffer.from(svg, "utf8");
  await sharp(svgBuf, { density: 144 })
    .resize(192, 192)
    .png({ compressionLevel: 9 })
    .toFile(path.join(ICONS_DIR, "icon-192.png"));

  await sharp(svgBuf, { density: 144 })
    .resize(512, 512)
    .png({ compressionLevel: 9 })
    .toFile(path.join(ICONS_DIR, "icon-512.png"));

  return [
    path.join(ICONS_DIR, "favicon.svg"),
    path.join(ICONS_DIR, "icon-192.png"),
    path.join(ICONS_DIR, "icon-512.png"),
  ];
}

function buildPashupatiMasterSvg(siteConfig, stopsFile) {
  const { geoBounds, restrictedZones } = siteConfig;

  const toPx = ([lat, lng]) => {
    const u = (lng - geoBounds.west) / (geoBounds.east - geoBounds.west);
    const v = (geoBounds.north - lat) / (geoBounds.north - geoBounds.south);
    return [Number((u * MASTER_SIZE).toFixed(2)), Number((v * MASTER_SIZE).toFixed(2))];
  };

  const ptsStr = (coordsList) => coordsList.map((c) => toPx(c).join(",")).join(" ");

  const pathSmooth = (coordsList) => {
    const pts = coordsList.map(toPx);
    if (pts.length === 0) return "";
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${pts[i][0]} ${pts[i][1]}`;
    }
    return d;
  };

  // Key georeferenced landmarks (aligned 1:1 to official PADT 2D DWG map)
  const westGate = toPx([27.71047, 85.34815]);
  const nandi = toPx([27.71044, 85.34847]);
  const mainTemple = toPx([27.71044, 85.3487]);
  const aryaGhat = toPx([27.71085, 85.34943]);
  const bhasmeshwar = toPx([27.70994, 85.34922]);
  const aaratiSteps = toPx([27.7106, 85.34971]);
  const pandra = toPx([27.71101, 85.35011]);
  const ramMandir = toPx([27.71019, 85.34989]);
  const gorakhnath = toPx([27.71088, 85.35203]);
  const vishwaroopa = toPx([27.7099, 85.35327]);
  const guhyeshwari = toPx([27.71187, 85.35384]);
  const kailash = toPx([27.71186, 85.34918]);

  // Restricted sanctum polygon
  const zonePoly = restrictedZones[0]?.polygon ?? [
    [27.71074, 85.34836],
    [27.71074, 85.34904],
    [27.71012, 85.34904],
    [27.71012, 85.34836],
  ];
  const zonePts = ptsStr(zonePoly);

  // Bagmati River spine (exact trace from full uncropped 2000x1414 PADT 2D DWG map)
  const overlayBounds = siteConfig.officialMapOverlay?.bounds ?? geoBounds;
  const dwgToLatLng = (x, y) => [
    overlayBounds.north - (y / OFFICIAL_2D_SIZE.height) * (overlayBounds.north - overlayBounds.south),
    overlayBounds.west + (x / OFFICIAL_2D_SIZE.width) * (overlayBounds.east - overlayBounds.west),
  ];
  const riverCenter = [
    [1375, 815],
    [1305, 735],
    [1255, 665],
    [1235, 650],
    [1150, 622],
    [1085, 588],
    [1060, 568],
    [1035, 585],
    [1024, 635],
    [1055, 672],
    [1052, 690],
    [1018, 710],
    [996, 752],
    [982, 810],
    [980, 880],
    [995, 955],
    [1028, 1045],
    [1062, 1135],
    [1045, 1225],
  ].map(([x, y]) => dwgToLatLng(x, y));
  const riverD = pathSmooth(riverCenter);

  // Woodland tree canopy helper (deterministic clusters proportioned for full-area scale)
  const treeCluster = (cx, cy, count, seed, rx = 56, ry = 44) => {
    const trees = [];
    for (let i = 0; i < count; i++) {
      const a = ((seed * 37 + i * 137.5) % 360) * (Math.PI / 180);
      const rFactor = 0.25 + (((seed + i * 29) % 100) / 100) * 0.75;
      const x = cx + Math.cos(a) * rx * rFactor;
      const y = cy + Math.sin(a) * ry * rFactor;
      const r = 7 + ((seed + i * 17) % 7);
      const greens = ["#597A4E", "#6B8B5B", "#7C9C69", "#4E6E46", "#8AA876"];
      const fill = greens[(seed + i) % greens.length];
      trees.push(
        `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
          <ellipse cx="1.5" cy="2.5" rx="${r}" ry="${(r * 0.82).toFixed(1)}" fill="#3E4E34" fill-opacity="0.16" />
          <circle cx="0" cy="0" r="${r}" fill="${fill}" stroke="#46603D" stroke-width="0.8" stroke-opacity="0.45" />
          <circle cx="${(-r * 0.24).toFixed(1)}" cy="${(-r * 0.26).toFixed(1)}" r="${(r * 0.52).toFixed(1)}" fill="#A5BF8E" fill-opacity="0.38" />
        </g>`
      );
    }
    return trees.join("\n");
  };

  // 15 Stone Domes for Pandra Shivalaya along East Bank diagonal terrace
  const pandraDomes = [];
  for (let i = 0; i < 11; i++) {
    const t = i / 10 - 0.5;
    const dx = pandra[0] + t * 24;
    const dy = pandra[1] - t * 40;
    pandraDomes.push(`
      <g transform="translate(${dx.toFixed(1)}, ${dy.toFixed(1)})">
        <rect x="-2.5" y="-1.5" width="5" height="4.5" rx="0.8" fill="#EFE6D3" stroke="#9F8B6C" stroke-width="0.7" />
        <polygon points="-2.2,-1.5 0,-5 2.2,-1.5" fill="#D5C4A1" stroke="#8C7756" stroke-width="0.6" />
      </g>
    `);
  }

  // Licchavi Chaityas on Kailash Hill
  const chaityas = [
    [kailash[0] - 16, kailash[1] + 6, 0.42],
    [kailash[0] + 5, kailash[1] - 8, 0.38],
    [kailash[0] + 16, kailash[1] + 10, 0.36],
  ]
    .map(
      ([cx, cy, sc]) => `
      <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${sc})">
        <ellipse cx="3" cy="12" rx="20" ry="9" fill="#6F5E45" fill-opacity="0.24" />
        <rect x="-17" y="-2" width="34" height="12" rx="3" fill="#DDD0B6" stroke="#8E7A5B" stroke-width="1.5" />
        <path d="M -13 -2 A 13 13 0 0 1 13 -2 Z" fill="#F2E9D5" stroke="#8E7A5B" stroke-width="1.5" />
        <rect x="-4" y="-19" width="8" height="5" fill="#D89B2B" />
        <polygon points="-5,-19 0,-28 5,-19" fill="#E8B74B" />
      </g>`
    )
    .join("\n");

  // Footpaths connecting major heritage routes (aligned to PADT 2D map)
  const footpaths = [
    [
      [27.71047, 85.3471],
      [27.71047, 85.34815],
      [27.71044, 85.34847],
    ],
    [
      [27.71047, 85.34815],
      [27.71095, 85.34832],
      [27.71108, 85.34905],
      [27.71085, 85.34943],
    ],
    [
      [27.71047, 85.34815],
      [27.70987, 85.34868],
      [27.70994, 85.34922],
    ],
    [
      [27.7106, 85.34971],
      [27.71101, 85.35011],
      [27.71045, 85.34995],
      [27.71019, 85.34989],
    ],
    [
      [27.71019, 85.34989],
      [27.71045, 85.35095],
      [27.71088, 85.35203],
      [27.7103, 85.35265],
      [27.7099, 85.35327],
    ],
    [
      [27.71088, 85.35203],
      [27.71148, 85.35295],
      [27.71187, 85.35384],
      [27.7124, 85.3521],
      [27.71285, 85.35055],
      [27.71225, 85.34975],
      [27.71186, 85.34918],
    ],
  ]
    .map(
      (line) =>
        `<path d="${pathSmooth(line)}" fill="none" stroke="#C5B089" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
         <path d="${pathSmooth(line)}" fill="none" stroke="#E9DEC4" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 3" />`
    )
    .join("\n");

  // Bridges over Bagmati (aligned to PADT 2D map)
  const bridgeNorth = toPx(dwgToLatLng(1058, 566));
  const bridgeMidUpper = toPx(dwgToLatLng(1002, 744));
  const bridgeCentral = toPx(dwgToLatLng(988, 796));

  const drawBridge = ([bx, by], width = 28, angle = -4) => `
    <g transform="translate(${bx}, ${by}) rotate(${angle})">
      <rect x="${-width / 2}" y="-5" width="${width}" height="10" rx="2" fill="#9E8768" stroke="#6E5A40" stroke-width="1" />
      <rect x="${-width / 2 + 2}" y="-3" width="${width - 4}" height="6" rx="1" fill="#D8C7A6" />
    </g>
  `;

  const escapeXml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  // Subtle heritage landmark cartography labels (proportioned for full-area map)
  const labels = [
    { pos: [27.71186, 85.34918], text: "KAILASH HILL", sub: "", dy: -22 },
    { pos: [27.71044, 85.3487], text: "PASHUPATINATH", sub: "", dy: -36 },
    { pos: [27.71047, 85.34815], text: "WEST GATE", sub: "", dy: 24 },
    { pos: [27.71101, 85.35011], text: "PANDRA SHIVALAYA", sub: "", dy: -30 },
    { pos: [27.71019, 85.34989], text: "RAM MANDIR", sub: "", dy: 22 },
    { pos: [27.71088, 85.35203], text: "MRIGASTHALI", sub: "", dy: -28 },
    { pos: [27.7099, 85.35327], text: "VISHWAROOPA", sub: "", dy: 28 },
    { pos: [27.71187, 85.35384], text: "GUHYESHWARI", sub: "", dy: -22 },
  ]
    .map(({ pos, text, sub, dy }) => {
      const [lx, ly] = toPx(pos);
      return `
        <g transform="translate(${lx}, ${ly + dy})">
          <text x="0" y="0" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="9" font-weight="700" letter-spacing="0.8" fill="#3D2B1F" stroke="#F7F1E3" stroke-width="3" paint-order="stroke">${escapeXml(text)}</text>
          ${
            sub
              ? `<text x="0" y="10" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="7" font-weight="600" fill="#5D4B3B" stroke="#F7F1E3" stroke-width="2.5" paint-order="stroke">${escapeXml(sub)}</text>`
              : ""
          }
        </g>
      `;
    })
    .join("\n");

  // Extra stop dots subtly embedded into terrain plaza markers
  const stopMarkers = stopsFile.stops
    .map((s) => {
      const [sx, sy] = toPx(s.coords);
      return `<circle cx="${sx}" cy="${sy}" r="8" fill="#B58D59" fill-opacity="0.28" stroke="#8C673A" stroke-opacity="0.45" stroke-width="1.5" />`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${MASTER_SIZE}" height="${MASTER_SIZE}" viewBox="0 0 ${MASTER_SIZE} ${MASTER_SIZE}">
  <defs>
    <linearGradient id="parchmentBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F7F1E2" />
      <stop offset="55%" stop-color="#F2E8D2" />
      <stop offset="100%" stop-color="#EAE0C6" />
    </linearGradient>
    <radialGradient id="hillGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#DCE4C7" stop-opacity="0.7" />
      <stop offset="100%" stop-color="#DCE4C7" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="goldRoof" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F6CE65" />
      <stop offset="55%" stop-color="#D99B2B" />
      <stop offset="100%" stop-color="#A86E14" />
    </linearGradient>
    <pattern id="restrictedHatch" width="16" height="16" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="16" stroke="#9E2A2B" stroke-width="2.5" stroke-opacity="0.22" />
    </pattern>
    <pattern id="stoneCourtyard" width="24" height="24" patternUnits="userSpaceOnUse">
      <rect width="24" height="24" fill="#E3D4B7" />
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#CBB794" stroke-width="1.2" />
    </pattern>
  </defs>

  <!-- Parchment Terrain Base -->
  <rect width="${MASTER_SIZE}" height="${MASTER_SIZE}" fill="url(#parchmentBg)" />

  <!-- Topographic Elevation Hills -->
  <ellipse cx="${kailash[0]}" cy="${kailash[1]}" rx="95" ry="70" fill="url(#hillGlow)" />
  <ellipse cx="${gorakhnath[0] + 20}" cy="${gorakhnath[1] - 5}" rx="150" ry="135" fill="url(#hillGlow)" />
  <ellipse cx="${guhyeshwari[0]}" cy="${guhyeshwari[1]}" rx="110" ry="80" fill="url(#hillGlow)" />

  <!-- Contour Rings: Kailash Hill -->
  <ellipse cx="${kailash[0]}" cy="${kailash[1]}" rx="80" ry="56" fill="none" stroke="#C6B89A" stroke-width="1" stroke-dasharray="5 3" />
  <ellipse cx="${kailash[0]}" cy="${kailash[1]}" rx="58" ry="40" fill="none" stroke="#B6A583" stroke-width="1" />
  <ellipse cx="${kailash[0]}" cy="${kailash[1]}" rx="36" ry="24" fill="#E9E0C8" stroke="#A69470" stroke-width="1" />

  <!-- Contour Rings: Mrigasthali Ridge -->
  <ellipse cx="${gorakhnath[0] + 15}" cy="${gorakhnath[1]}" rx="130" ry="115" fill="none" stroke="#BFC5A2" stroke-width="1" stroke-dasharray="6 3" />
  <ellipse cx="${gorakhnath[0] + 12}" cy="${gorakhnath[1] - 4}" rx="98" ry="84" fill="none" stroke="#ACB68C" stroke-width="1" />
  <ellipse cx="${gorakhnath[0] + 6}" cy="${gorakhnath[1] - 6}" rx="64" ry="54" fill="#DFE4C9" stroke="#96A474" stroke-width="1" />

  <!-- Bagmati River Valley & Stone Embankments -->
  <path d="${riverD}" fill="none" stroke="#C8B696" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" />
  <path d="${riverD}" fill="none" stroke="#B09A77" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" />
  <path d="${riverD}" fill="none" stroke="#1E6873" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" />
  <path d="${riverD}" fill="none" stroke="#2D8490" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" />
  <path d="${riverD}" fill="none" stroke="#4CA4AF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
  <path d="${riverD}" fill="none" stroke="#8BD0D6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="10 8" stroke-opacity="0.7" />

  <!-- West Bank Stone Ghats (Arya Ghat & Bhasmeshwar Ghat) -->
  <g>
    <rect x="${aryaGhat[0] - 14}" y="${aryaGhat[1] - 22}" width="20" height="44" rx="2" fill="#DDD0B6" stroke="#8C7756" stroke-width="1" />
    <rect x="${bhasmeshwar[0] - 14}" y="${bhasmeshwar[1] - 20}" width="20" height="44" rx="2" fill="#DDD0B6" stroke="#8C7756" stroke-width="1" />
  </g>

  <!-- East Bank Aarati Amphitheater Steps & Pandra Terrace -->
  <g>
    <rect x="${aaratiSteps[0] - 8}" y="${aaratiSteps[1] - 28}" width="34" height="60" rx="3" fill="#E6D9BE" stroke="#957E5D" stroke-width="1" />
    <circle cx="${aaratiSteps[0] + 2}" cy="${aaratiSteps[1] - 10}" r="2.5" fill="#D97B24" />
    <circle cx="${aaratiSteps[0] + 2}" cy="${aaratiSteps[1]}" r="3" fill="#E89B2D" />
    <circle cx="${aaratiSteps[0] + 2}" cy="${aaratiSteps[1] + 10}" r="2.5" fill="#D97B24" />
  </g>

  <!-- River Bridges -->
  ${drawBridge(bridgeNorth, 34, -14)}
  ${drawBridge(bridgeMidUpper, 30, 4)}
  ${drawBridge(bridgeCentral, 30, -2)}

  <!-- Illustrated Stone Footpaths -->
  ${footpaths}

  <!-- West Gate Entrance Plaza -->
  <rect x="${westGate[0] - 22}" y="${westGate[1] - 18}" width="40" height="36" rx="5" fill="#E3D3B3" stroke="#9B8360" stroke-width="1" />
  <g transform="translate(${westGate[0]}, ${westGate[1]}) scale(0.35)">
    <rect x="-18" y="-28" width="36" height="56" rx="4" fill="#9E2A2B" stroke="#D89B2B" stroke-width="3" />
    <polygon points="-24,-22 0,-42 24,-22" fill="url(#goldRoof)" stroke="#754E10" stroke-width="1.5" />
  </g>

  <!-- Restricted Inner Sanctum Courtyard (Pixel-Aligned to geoBounds) -->
  <polygon points="${zonePts}" fill="url(#stoneCourtyard)" stroke="#8C2323" stroke-width="2" />
  <polygon points="${zonePts}" fill="url(#restrictedHatch)" />

  <!-- Great Nandi Sculpture inside Courtyard -->
  <g transform="translate(${nandi[0]}, ${nandi[1]}) scale(0.32)">
    <ellipse cx="4" cy="8" rx="22" ry="13" fill="#4E3B2C" fill-opacity="0.28" />
    <rect x="-18" y="-12" width="36" height="24" rx="4" fill="#C7B492" stroke="#7A6547" stroke-width="2" />
    <ellipse cx="0" cy="-2" rx="13" ry="8" fill="#E7B346" stroke="#8F6314" stroke-width="1.5" />
    <circle cx="11" cy="-4" r="5" fill="#F2C864" stroke="#8F6314" stroke-width="1.2" />
  </g>

  <!-- Main Pashupatinath 2.5D Isometric Two-Tier Golden Pagoda -->
  <g transform="translate(${mainTemple[0]}, ${mainTemple[1]}) scale(0.32)">
    <polygon points="-58,36 62,36 82,58 -36,58" fill="#423020" fill-opacity="0.25" />
    <rect x="-56" y="-22" width="112" height="62" rx="4" fill="#7D2021" stroke="#4D1314" stroke-width="2.5" />
    <polygon points="0,-54 -72,18 72,18" fill="url(#goldRoof)" stroke="#734A0E" stroke-width="2" />
    <polygon points="-64,18 64,18 54,28 -54,28" fill="#5D1617" />
    <rect x="-36" y="-56" width="72" height="32" fill="#8C2526" stroke="#D89B2B" stroke-width="2" />
    <polygon points="0,-96 -52,-46 52,-46" fill="url(#goldRoof)" stroke="#734A0E" stroke-width="2" />
    <line x1="0" y1="-96" x2="0" y2="-122" stroke="#F5CA5C" stroke-width="5" stroke-linecap="round" />
    <circle cx="0" cy="-124" r="6" fill="#F9DC85" stroke="#8C5D10" stroke-width="1.5" />
  </g>

  <!-- Pandra Shivalaya 15 Stone Shrines -->
  ${pandraDomes.join("\n")}

  <!-- Ram Mandir & Ascetic Caves (Southeast Bank) -->
  <g transform="translate(${ramMandir[0]}, ${ramMandir[1]}) scale(0.34)">
    <rect x="-46" y="-28" width="92" height="58" rx="6" fill="#E3D2B2" stroke="#8E7858" stroke-width="2" />
    <path d="M -38 24 A 10 12 0 0 1 -18 24 Z" fill="#46372C" />
    <path d="M -10 24 A 10 12 0 0 1 10 24 Z" fill="#46372C" />
    <path d="M 18 24 A 10 12 0 0 1 38 24 Z" fill="#46372C" />
    <rect x="-20" y="-22" width="40" height="24" fill="#9A3E2A" stroke="#6B281B" stroke-width="1.5" />
    <polygon points="0,-42 -28,-18 28,-18" fill="#C97334" stroke="#6B281B" stroke-width="1.5" />
  </g>

  <!-- Woodland Canopies (Mrigasthali, Guhyeshwari, Kailash Pines) -->
  ${treeCluster(gorakhnath[0] + 4, gorakhnath[1] - 12, 22, 11, 70, 56)}
  ${treeCluster(gorakhnath[0] - 28, gorakhnath[1] + 58, 14, 23, 48, 42)}
  ${treeCluster(guhyeshwari[0] + 10, guhyeshwari[1] + 8, 16, 37, 60, 40)}
  ${treeCluster(kailash[0] - 34, kailash[1] - 18, 12, 53, 38, 30)}
  ${treeCluster(vishwaroopa[0] + 14, vishwaroopa[1] + 38, 14, 71, 44, 38)}

  <!-- Gorakhnath Brick Shikhara Spire -->
  <g transform="translate(${gorakhnath[0]}, ${gorakhnath[1]}) scale(0.35)">
    <ellipse cx="4" cy="14" rx="34" ry="16" fill="#3E3524" fill-opacity="0.26" />
    <rect x="-26" y="-8" width="52" height="24" rx="3" fill="#B64B32" stroke="#752C1B" stroke-width="2" />
    <path d="M -20 -8 Q -14 -48 0 -64 Q 14 -48 20 -8 Z" fill="#C9593B" stroke="#752C1B" stroke-width="2" />
    <circle cx="0" cy="-68" r="5" fill="#F2C65A" />
  </g>

  <!-- Vishwaroopa Courtyard -->
  <g transform="translate(${vishwaroopa[0]}, ${vishwaroopa[1]}) scale(0.36)">
    <rect x="-56" y="-44" width="112" height="88" rx="6" fill="#E4D6BA" stroke="#8C7554" stroke-width="3" />
    <rect x="-24" y="-20" width="48" height="40" fill="#B55B3D" stroke="#6F311E" stroke-width="2" />
    <polygon points="0,-36 -30,-14 30,-14" fill="#D5863C" stroke="#6F311E" stroke-width="1.5" />
  </g>

  <!-- Guhyeshwari North Shrine Pavilion -->
  <g transform="translate(${guhyeshwari[0]}, ${guhyeshwari[1]}) scale(0.36)">
    <rect x="-42" y="-26" width="84" height="52" rx="6" fill="#E8DBC1" stroke="#8C7554" stroke-width="2.5" />
    <polygon points="0,-40 -34,-12 34,-12" fill="url(#goldRoof)" stroke="#754E10" stroke-width="1.8" />
  </g>

  <!-- Kailash Hill Licchavi Chaityas -->
  ${chaityas}

  <!-- Subtle Terrain Stop Anchor Rings -->
  ${stopMarkers}

  <!-- Cartography Labels -->
  ${labels}

  <!-- River Name Label -->
  <text x="${aryaGhat[0] + 34}" y="${aryaGhat[1] - 150}" transform="rotate(-74 ${aryaGhat[0] + 34} ${aryaGhat[1] - 150})" font-family="Georgia, 'Times New Roman', serif" font-size="18" font-style="italic" letter-spacing="4" fill="#185159" stroke="#E9F4F5" stroke-opacity="0.7" stroke-width="4" paint-order="stroke">BAGMATI RIVER</text>

  <!-- Cartographic Border Frame -->
  <rect x="16" y="16" width="${MASTER_SIZE - 32}" height="${MASTER_SIZE - 32}" fill="none" stroke="#8C7352" stroke-width="3" stroke-opacity="0.65" />
  <rect x="24" y="24" width="${MASTER_SIZE - 48}" height="${MASTER_SIZE - 48}" fill="none" stroke="#8C7352" stroke-width="1" stroke-opacity="0.4" />

  <!-- Classic Compass Rose (SW Corner) -->
  <g transform="translate(154, 1880)">
    <circle cx="0" cy="0" r="64" fill="#F7F1E3" fill-opacity="0.88" stroke="#7A6243" stroke-width="2.5" />
    <circle cx="0" cy="0" r="54" fill="none" stroke="#B7A07B" stroke-width="1.2" stroke-dasharray="4 4" />
    <polygon points="0,-48 11,-10 0,-18 -11,-10" fill="#9E2A2B" />
    <polygon points="0,48 11,10 0,18 -11,10" fill="#7A6243" />
    <polygon points="-48,0 -10,-11 -18,0 -10,11" fill="#7A6243" />
    <polygon points="48,0 10,-11 18,0 10,11" fill="#7A6243" />
    <circle cx="0" cy="0" r="6" fill="#D89B2B" />
    <text x="0" y="-54" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#9E2A2B">N</text>
    <text x="0" y="68" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#5D4B3B">S</text>
    <text x="64" y="5" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#5D4B3B">E</text>
    <text x="-64" y="5" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#5D4B3B">W</text>
  </g>

  <!-- Scale Bar (SE Corner) -->
  <g transform="translate(1740, 1930)">
    <rect x="-24" y="-34" width="236" height="58" rx="8" fill="#F7F1E3" fill-opacity="0.88" stroke="#8C7352" stroke-width="1.5" />
    <line x1="0" y1="0" x2="188" y2="0" stroke="#3D2B1F" stroke-width="3" />
    <line x1="0" y1="-8" x2="0" y2="8" stroke="#3D2B1F" stroke-width="3" />
    <line x1="94" y1="-6" x2="94" y2="6" stroke="#3D2B1F" stroke-width="2" />
    <line x1="188" y1="-8" x2="188" y2="8" stroke="#3D2B1F" stroke-width="3" />
    <text x="94" y="-12" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#3D2B1F">approx. 60 m · Pashupati Sanctum</text>
  </g>
</svg>
`;
}

async function generateOfficial2dOverlay() {
  if (!fs.existsSync(OFFICIAL_2D_MAP_SOURCE)) {
    return null;
  }
  const outPath = path.join(SITE_DIR, "official-2d-map.webp");
  // Export the full uncropped 2000x1414 official PADT 2D map at native resolution
  const webpBuf = await sharp(OFFICIAL_2D_MAP_SOURCE)
    .webp({ quality: 86, effort: 4 })
    .toBuffer();
  fs.writeFileSync(outPath, webpBuf);
  return { path: outPath, bytes: webpBuf.length };
}

async function generateMapTiles(siteConfig, stopsFile) {
  // Clean existing map-tiles directory so stale tiles never remain
  fs.rmSync(TILES_DIR, { recursive: true, force: true });
  ensureDir(TILES_DIR);

  const masterSvg = buildPashupatiMasterSvg(siteConfig, stopsFile);
  // Save vector master SVG for crisp infinite-resolution zooming on high-DPI displays
  const vectorSvgPath = path.join(SITE_DIR, "map-vector.svg");
  fs.writeFileSync(vectorSvgPath, masterSvg, "utf8");
  const vectorSvgBytes = Buffer.byteLength(masterSvg, "utf8");

  // Rasterize once into an uncompressed raw PNG buffer for fast lossless slicing
  const masterBuffer = await sharp(Buffer.from(masterSvg, "utf8"), { density: 72 })
    .resize(MASTER_SIZE, MASTER_SIZE)
    .png({ compressionLevel: 1 })
    .toBuffer();

  const tiles = [];
  let totalBytes = 0;

  for (let z = 0; z <= MAX_ZOOM; z++) {
    const grid = 2 ** z;
    const cellPx = MASTER_SIZE / grid;

    for (let x = 0; x < grid; x++) {
      const tileDir = path.join(TILES_DIR, String(z), String(x));
      ensureDir(tileDir);

      for (let y = 0; y < grid; y++) {
        const outPath = path.join(tileDir, `${y}.webp`);
        let pipeline = sharp(masterBuffer).extract({
          left: x * cellPx,
          top: y * cellPx,
          width: cellPx,
          height: cellPx,
        });

        if (cellPx !== TILE_SIZE) {
          pipeline = pipeline.resize(TILE_SIZE, TILE_SIZE, {
            kernel: sharp.kernel.lanczos3,
          });
        }

        const webpBuf = await pipeline.webp({ quality: 82, effort: 4 }).toBuffer();
        fs.writeFileSync(outPath, webpBuf);

        const bytes = webpBuf.length;
        totalBytes += bytes;
        tiles.push({
          z,
          x,
          y,
          url: `/sites/${SITE_ID}/map-tiles/${z}/${x}/${y}.webp`,
          bytes,
        });
      }
    }
  }

  const manifest = {
    siteId: SITE_ID,
    tileSize: TILE_SIZE,
    totalTiles: tiles.length,
    totalBytes,
    vectorSvgBytes,
    tiles,
  };

  const manifestPath = path.join(SITE_DIR, "tiles-manifest.json");
  writeJson(manifestPath, manifest);
  return manifest;
}

/**
 * Parses a RIFF WAVE buffer and returns exact audio duration in seconds (`dataSize / byteRate`).
 */
function parseWavInfo(buf) {
  if (buf.length < 44) {
    throw new Error(`Invalid WAV buffer (${buf.length} bytes)`);
  }
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("File is not a valid RIFF WAVE container");
  }

  let offset = 12;
  let byteRate = 0;
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const payloadOffset = offset + 8;

    if (chunkId === "fmt " && payloadOffset + 16 <= buf.length) {
      channels = buf.readUInt16LE(payloadOffset + 2);
      sampleRate = buf.readUInt32LE(payloadOffset + 4);
      byteRate = buf.readUInt32LE(payloadOffset + 8);
      bitsPerSample = buf.readUInt16LE(payloadOffset + 14);
    } else if (chunkId === "data") {
      dataSize = chunkSize;
      break;
    }

    offset = payloadOffset + chunkSize + (chunkSize % 2);
  }

  if (byteRate <= 0 || dataSize <= 0) {
    return { valid: false, durationSec: 0, byteRate, sampleRate, channels, bitsPerSample, dataSize };
  }

  const durationSec = dataSize / byteRate;
  return {
    valid: true,
    durationSec,
    byteRate,
    sampleRate,
    channels,
    bitsPerSample,
    dataSize,
  };
}

/**
 * Attempts macOS `/usr/bin/say` + `/usr/bin/afconvert -f WAVE -d UI8@11025`.
 * Returns true only if the resulting WAV contains real spoken audio (>= 5s).
 */
function trySynthesizeWithSay(text, outWavPath) {
  if (process.platform !== "darwin") return false;
  if (!fs.existsSync("/usr/bin/say") || !fs.existsSync("/usr/bin/afconvert")) return false;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pashupati-say-"));
  const aiffPath = path.join(tmpDir, "speech.aiff");
  const wavTmpPath = path.join(tmpDir, "speech.wav");

  try {
    execFileSync("/usr/bin/say", ["-r", "165", "-o", aiffPath, text], {
      stdio: "ignore",
      timeout: 15000,
    });
    execFileSync(
      "/usr/bin/afconvert",
      ["-f", "WAVE", "-d", "UI8@11025", aiffPath, wavTmpPath],
      { stdio: "ignore", timeout: 15000 }
    );
    const wavBuf = fs.readFileSync(wavTmpPath);
    const info = parseWavInfo(wavBuf);
    if (info.valid && info.durationSec >= 5) {
      fs.copyFileSync(wavTmpPath, outWavPath);
      return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Deterministic pure-JS harmonic Tibetan singing-bowl + temple-bell PCM WAV generator.
 * Produces standard 8-bit unsigned 11025 Hz mono RIFF WAVE (`UI8@11025`).
 */
function generateSingingBowlWav(stop, outWavPath) {
  const sampleRate = 11025;
  const wordCount = stop.transcript.trim().split(/\s+/).length;
  const durationSec = Math.max(15, Math.min(24, Math.round(wordCount / 2.6)));
  const totalSamples = sampleRate * durationSec;

  // Pentatonic sacred frequencies (Hz) rotated cleanly per stop order
  const baseScale = [220.0, 246.94, 261.63, 293.66, 329.63, 392.0];
  const f0 = baseScale[(stop.order - 1) % baseScale.length];
  const f1 = f0 * 1.5; // fifth harmonic
  const f2 = f0 * 2.02; // singing bowl partial shimmer
  const f3 = f0 * 2.98; // bell chime partial

  const headerSize = 44;
  const buf = Buffer.alloc(headerSize + totalSamples);

  // RIFF Header
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + totalSamples, 4);
  buf.write("WAVE", 8, "ascii");

  // fmt chunk (PCM, 1 ch, 11025 Hz, 8-bit unsigned)
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16); // Subchunk1Size
  buf.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  buf.writeUInt16LE(1, 22); // NumChannels = 1
  buf.writeUInt32LE(sampleRate, 24); // SampleRate
  buf.writeUInt32LE(sampleRate, 28); // ByteRate = SampleRate * 1 * 1
  buf.writeUInt16LE(1, 32); // BlockAlign
  buf.writeUInt16LE(8, 34); // BitsPerSample

  // data chunk
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(totalSamples, 40);

  const strikeInterval = 4.5; // gentle temple bell strike every 4.5 seconds
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;

    // Overall gentle fade-in (0.4s) & fade-out (1.2s)
    const fadeIn = Math.min(1, t / 0.4);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 1.2));
    const masterEnv = fadeIn * fadeOut;

    // Periodic singing bowl resonance pulse
    const cycleT = t % strikeInterval;
    const strikeEnv = Math.min(1, cycleT / 0.04) * Math.exp(-cycleT * 0.42);
    const droneEnv = 0.25 + 0.12 * Math.sin(2 * Math.PI * 0.18 * t);

    const wave =
      (0.46 * Math.sin(2 * Math.PI * f0 * t) +
        0.24 * Math.sin(2 * Math.PI * f1 * t) +
        0.18 * Math.sin(2 * Math.PI * f2 * t) +
        0.12 * Math.sin(2 * Math.PI * f3 * t) * strikeEnv) *
      (0.55 * strikeEnv + 0.45 * droneEnv);

    const sampleFloat = Math.max(-0.92, Math.min(0.92, wave * masterEnv * 0.72));
    const u8 = Math.round((sampleFloat + 1) * 127.5);
    buf[headerSize + i] = Math.max(0, Math.min(255, u8));
  }

  fs.writeFileSync(outWavPath, buf);
}

function generateAudioFiles(stopsFile) {
  ensureDir(AUDIO_DIR);

  let sayCount = 0;
  let fallbackCount = 0;
  let totalAudioBytes = 0;

  for (const stop of stopsFile.stops) {
    const relPath = stop.audioUrl.replace(/^\/+/, "");
    const outWavPath = path.join(PUBLIC_DIR, relPath);
    ensureDir(path.dirname(outWavPath));

    const usedSay = trySynthesizeWithSay(stop.transcript, outWavPath);
    if (usedSay) {
      sayCount += 1;
    } else {
      generateSingingBowlWav(stop, outWavPath);
      fallbackCount += 1;
    }

    const wavBuf = fs.readFileSync(outWavPath);
    const wavInfo = parseWavInfo(wavBuf);
    if (!wavInfo.valid || wavInfo.durationSec <= 0) {
      throw new Error(`Generated WAV invalid for ${stop.id}: ${outWavPath}`);
    }

    stop.durationSec = Math.round(wavInfo.durationSec);
    totalAudioBytes += wavBuf.length;
  }

  return {
    count: stopsFile.stops.length,
    sayCount,
    fallbackCount,
    totalAudioBytes,
  };
}

async function main() {
  const siteConfigPath = path.join(SITE_DIR, "site.config.json");
  const stopsPath = path.join(SITE_DIR, "stops.json");
  const routesPath = path.join(SITE_DIR, "routes.json");
  const amenitiesPath = path.join(SITE_DIR, "amenities.json");

  const siteConfig = readJson(siteConfigPath);
  const stopsFile = readJson(stopsPath);

  console.log("1/3 Generating PWA icons...");
  const iconPaths = await generateIcons();

  console.log("2/3 Generating 2.5D illustrated Pashupati map tiles (z=0..3) & official 2D PADT overlay...");
  const tilesManifest = await generateMapTiles(siteConfig, stopsFile);
  const official2dOverlay = await generateOfficial2dOverlay();

  console.log("3/3 Generating 12 playable stop WAV files & updating durationSec...");
  const audioResult = generateAudioFiles(stopsFile);
  writeJson(stopsPath, stopsFile);

  // Measure total offline bundle size strictly
  const jsonFiles = [
    siteConfigPath,
    stopsPath,
    routesPath,
    amenitiesPath,
    path.join(SITE_DIR, "tiles-manifest.json"),
  ];
  const jsonBytes = jsonFiles.reduce((sum, f) => sum + fs.statSync(f).size, 0);
  const overlayBytes = official2dOverlay?.bytes ?? 0;
  const vectorBytes = tilesManifest.vectorSvgBytes ?? 0;
  const totalBundleBytes =
    jsonBytes + tilesManifest.totalBytes + vectorBytes + overlayBytes + audioResult.totalAudioBytes;

  if (tilesManifest.totalTiles !== 85) {
    throw new Error(`Expected 85 map tiles, got ${tilesManifest.totalTiles}`);
  }
  if (audioResult.count !== 12) {
    throw new Error(`Expected 12 audio files, got ${audioResult.count}`);
  }
  if (totalBundleBytes >= MAX_OFFLINE_BUNDLE_BYTES) {
    throw new Error(
      `Offline bundle size ${totalBundleBytes} bytes exceeds 15 MB limit (${MAX_OFFLINE_BUNDLE_BYTES} bytes)`
    );
  }

  const mb = (n) => `${(n / (1024 * 1024)).toFixed(2)} MB`;
  console.log("\nAsset generation complete:");
  console.log(`- Icons: ${iconPaths.length} files (${iconPaths.map((p) => path.basename(p)).join(", ")})`);
  console.log(`- Map tiles: ${tilesManifest.totalTiles} .webp tiles (${mb(tilesManifest.totalBytes)})`);
  console.log(
    `- Audio files: ${audioResult.count} .wav files (${mb(audioResult.totalAudioBytes)}, say=${audioResult.sayCount}, singingBowlFallback=${audioResult.fallbackCount})`
  );
  console.log(`- Config JSONs: ${jsonFiles.length} files (${(jsonBytes / 1024).toFixed(1)} KB)`);
  console.log(`- Total Pashupati Offline Bundle: ${totalBundleBytes} bytes (${mb(totalBundleBytes)}) < 15.00 MB OK`);
}

main().catch((err) => {
  console.error("Asset generation failed:", err);
  process.exit(1);
});
