/**
 * Generates the self-hosted brand artwork used across the site.
 * Everything is deterministic SVG so the site ships with premium-looking
 * imagery without any third-party asset dependency.
 *
 * Run with: npm run art
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const OUT = join(process.cwd(), 'public', 'art');

const PALETTES = [
  ['#5CF2C0', '#2FD9A4'],
  ['#A78BFA', '#7C5CF0'],
  ['#F7D774', '#E0A93B'],
  ['#7DD3FC', '#3B82F6'],
  ['#FDA4AF', '#E11D48'],
  ['#F0ABFC', '#A21CAF'],
];

const PRODUCTS = [
  { slug: 'nebula-pro-12000', kind: 'disposable', label: 'NEBULA PRO', palette: 0 },
  { slug: 'aurora-x-pod-kit', kind: 'pod', label: 'AURORA X', palette: 1 },
  { slug: 'vanta-vertex-200w', kind: 'mod', label: 'VERTEX 200W', palette: 2 },
  { slug: 'solstice-mango-ice-60ml', kind: 'liquid', label: 'MANGO ICE', palette: 3 },
  { slug: 'halo-blue-razz-8000', kind: 'disposable', label: 'HALO 8000', palette: 4 },
  { slug: 'lumen-pod-system', kind: 'pod', label: 'LUMEN', palette: 0 },
  { slug: 'cirrus-replacement-pods', kind: 'coil', label: 'CIRRUS PODS', palette: 1 },
  { slug: 'vanta-mesh-coils', kind: 'coil', label: 'MESH COILS', palette: 2 },
  { slug: 'midnight-orchard-60ml', kind: 'liquid', label: 'ORCHARD', palette: 5 },
  { slug: 'eclipse-travel-case', kind: 'accessory', label: 'ECLIPSE CASE', palette: 3 },
  { slug: 'kaito-sakura-pod', kind: 'pod', label: 'SAKURA', palette: 4 },
  { slug: 'nebula-air-mini', kind: 'disposable', label: 'AIR MINI', palette: 0 },
];

const BRANDS = [
  { slug: 'nebula-labs', label: 'NEBULA LABS', palette: 0 },
  { slug: 'aurora-vape-co', label: 'AURORA', palette: 1 },
  { slug: 'vanta-works', label: 'VANTA WORKS', palette: 2 },
  { slug: 'solstice-botanics', label: 'SOLSTICE', palette: 3 },
  { slug: 'kaito-electronics', label: 'KAITO', palette: 4 },
];

const STORES = [
  { slug: 'london-soho', label: 'LONDON', palette: 0 },
  { slug: 'manchester-northern-quarter', label: 'MANCHESTER', palette: 1 },
  { slug: 'dubai-marina', label: 'DUBAI', palette: 2 },
  { slug: 'berlin-mitte', label: 'BERLIN', palette: 3 },
  { slug: 'toronto-queen-west', label: 'TORONTO', palette: 4 },
  { slug: 'kuala-lumpur-bukit-bintang', label: 'KUALA LUMPUR', palette: 5 },
];

function head(w, h, accent, accent2, id) {
  return `<defs>
    <linearGradient id="metal-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2A3140"/>
      <stop offset="35%" stop-color="#141A24"/>
      <stop offset="55%" stop-color="#3A4354"/>
      <stop offset="100%" stop-color="#0B0F16"/>
    </linearGradient>
    <linearGradient id="accent-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${accent2}"/>
    </linearGradient>
    <linearGradient id="glass-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${accent2}" stop-opacity="0.08"/>
    </linearGradient>
    <radialGradient id="glow-${id}" cx="50%" cy="38%" r="52%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.42"/>
      <stop offset="55%" stop-color="${accent2}" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="floor-${id}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid-${id}" width="60" height="60" patternUnits="userSpaceOnUse">
      <path d="M60 0H0V60" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="#06080D"/>
  <rect width="${w}" height="${h}" fill="url(#grid-${id})"/>
  <ellipse cx="${w / 2}" cy="${h * 0.38}" rx="${w * 0.62}" ry="${h * 0.42}" fill="url(#glow-${id})"/>
  <ellipse cx="${w / 2}" cy="${h * 0.83}" rx="${w * 0.3}" ry="${h * 0.045}" fill="url(#floor-${id})"/>`;
}

function shape(kind, id, cx, cy) {
  const metal = `url(#metal-${id})`;
  const accent = `url(#accent-${id})`;
  const glass = `url(#glass-${id})`;
  const shadow = `filter="url(#soft-${id})"`;

  if (kind === 'disposable') {
    return `
    <g ${shadow}>
      <rect x="${cx - 52}" y="${cy - 250}" width="104" height="480" rx="52" fill="${metal}"/>
      <rect x="${cx - 52}" y="${cy - 250}" width="104" height="480" rx="52" fill="none" stroke="rgba(255,255,255,0.14)"/>
      <rect x="${cx - 38}" y="${cy - 170}" width="76" height="300" rx="38" fill="${glass}"/>
      <rect x="${cx - 20}" y="${cy - 288}" width="40" height="46" rx="18" fill="${metal}"/>
      <rect x="${cx - 46}" y="${cy + 130}" width="92" height="4" rx="2" fill="${accent}" opacity="0.9"/>
      <circle cx="${cx}" cy="${cy + 205}" r="10" fill="${accent}" opacity="0.85"/>
    </g>`;
  }
  if (kind === 'pod') {
    return `
    <g ${shadow}>
      <rect x="${cx - 60}" y="${cy - 190}" width="120" height="380" rx="26" fill="${metal}"/>
      <rect x="${cx - 60}" y="${cy - 190}" width="120" height="380" rx="26" fill="none" stroke="rgba(255,255,255,0.16)"/>
      <rect x="${cx - 44}" y="${cy - 150}" width="88" height="120" rx="16" fill="${glass}"/>
      <rect x="${cx - 34}" y="${cy - 300}" width="68" height="120" rx="20" fill="#0E1219" stroke="rgba(255,255,255,0.12)"/>
      <rect x="${cx - 26}" y="${cy - 292}" width="52" height="86" rx="14" fill="${glass}" opacity="0.8"/>
      <rect x="${cx - 40}" y="${cy + 20}" width="80" height="8" rx="4" fill="${accent}" opacity="0.75"/>
      <rect x="${cx - 26}" y="${cy + 60}" width="52" height="6" rx="3" fill="rgba(255,255,255,0.22)"/>
    </g>`;
  }
  if (kind === 'mod') {
    return `
    <g ${shadow}>
      <rect x="${cx - 105}" y="${cy - 170}" width="210" height="360" rx="24" fill="${metal}"/>
      <rect x="${cx - 105}" y="${cy - 170}" width="210" height="360" rx="24" fill="none" stroke="rgba(255,255,255,0.16)"/>
      <rect x="${cx - 82}" y="${cy - 140}" width="164" height="120" rx="12" fill="#05070B" stroke="rgba(255,255,255,0.1)"/>
      <rect x="${cx - 66}" y="${cy - 124}" width="86" height="8" rx="4" fill="${accent}" opacity="0.85"/>
      <rect x="${cx - 66}" y="${cy - 104}" width="54" height="6" rx="3" fill="rgba(255,255,255,0.3)"/>
      <circle cx="${cx + 46}" cy="${cy - 96}" r="16" fill="${glass}" stroke="${accent}" stroke-width="2"/>
      <rect x="${cx - 70}" y="${cy + 20}" width="140" height="120" rx="16" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.1)"/>
      <rect x="${cx - 40}" y="${cy - 300}" width="80" height="140" rx="14" fill="#0B0F16" stroke="rgba(255,255,255,0.14)"/>
      <rect x="${cx - 28}" y="${cy - 288}" width="56" height="96" rx="10" fill="${glass}"/>
    </g>`;
  }
  if (kind === 'liquid') {
    return `
    <g ${shadow}>
      <rect x="${cx - 88}" y="${cy - 130}" width="176" height="330" rx="30" fill="${metal}"/>
      <rect x="${cx - 88}" y="${cy - 130}" width="176" height="330" rx="30" fill="none" stroke="rgba(255,255,255,0.14)"/>
      <rect x="${cx - 70}" y="${cy - 100}" width="140" height="270" rx="20" fill="${glass}"/>
      <rect x="${cx - 34}" y="${cy - 210}" width="68" height="86" rx="10" fill="#0E1219" stroke="rgba(255,255,255,0.16)"/>
      <rect x="${cx - 46}" y="${cy - 232}" width="92" height="26" rx="10" fill="${metal}"/>
      <rect x="${cx - 62}" y="${cy + 10}" width="124" height="86" rx="12" fill="rgba(4,6,10,0.72)" stroke="rgba(255,255,255,0.14)"/>
      <rect x="${cx - 44}" y="${cy + 34}" width="88" height="8" rx="4" fill="${accent}" opacity="0.9"/>
      <rect x="${cx - 44}" y="${cy + 54}" width="58" height="6" rx="3" fill="rgba(255,255,255,0.35)"/>
      <rect x="${cx - 44}" y="${cy + 70}" width="70" height="6" rx="3" fill="rgba(255,255,255,0.2)"/>
    </g>`;
  }
  if (kind === 'coil') {
    return `
    <g ${shadow}>
      <rect x="${cx - 120}" y="${cy - 150}" width="240" height="300" rx="18" fill="${metal}"/>
      <rect x="${cx - 120}" y="${cy - 150}" width="240" height="300" rx="18" fill="none" stroke="rgba(255,255,255,0.16)"/>
      <rect x="${cx - 98}" y="${cy - 126}" width="196" height="252" rx="12" fill="rgba(4,6,10,0.6)"/>
      <circle cx="${cx}" cy="${cy - 20}" r="64" fill="none" stroke="${accent}" stroke-width="10" opacity="0.85"/>
      <circle cx="${cx}" cy="${cy - 20}" r="38" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="6"/>
      <circle cx="${cx}" cy="${cy - 20}" r="12" fill="${glass}"/>
      <rect x="${cx - 60}" y="${cy + 66}" width="120" height="8" rx="4" fill="rgba(255,255,255,0.3)"/>
      <rect x="${cx - 40}" y="${cy + 88}" width="80" height="6" rx="3" fill="${accent}" opacity="0.7"/>
    </g>`;
  }
  return `
    <g ${shadow}>
      <rect x="${cx - 135}" y="${cy - 135}" width="270" height="270" rx="34" fill="${metal}"/>
      <rect x="${cx - 135}" y="${cy - 135}" width="270" height="270" rx="34" fill="none" stroke="rgba(255,255,255,0.16)"/>
      <rect x="${cx - 112}" y="${cy - 112}" width="224" height="224" rx="24" fill="rgba(4,6,10,0.55)"/>
      <path d="M${cx - 112} ${cy - 20} H${cx + 112}" stroke="rgba(255,255,255,0.16)" stroke-width="3" stroke-dasharray="10 8"/>
      <circle cx="${cx}" cy="${cy - 20}" r="22" fill="${glass}" stroke="${accent}" stroke-width="3"/>
      <rect x="${cx - 56}" y="${cy + 46}" width="112" height="8" rx="4" fill="${accent}" opacity="0.8"/>
      <rect x="${cx - 36}" y="${cy + 68}" width="72" height="6" rx="3" fill="rgba(255,255,255,0.25)"/>
    </g>`;
}

function label(text, cx, y, accent) {
  return `<text x="${cx}" y="${y}" text-anchor="middle" font-family="Inter, system-ui, sans-serif"
    font-size="26" letter-spacing="10" fill="rgba(255,255,255,0.82)">${text}</text>
  <text x="${cx}" y="${y + 30}" text-anchor="middle" font-family="Inter, system-ui, sans-serif"
    font-size="15" letter-spacing="7" fill="${accent}" opacity="0.85">VAPELAND</text>`;
}

function productSvg({ kind, label: text, palette }) {
  const id = Math.random().toString(36).slice(2, 8);
  const [accent, accent2] = PALETTES[palette];
  const w = 900;
  const h = 1100;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${text}">
  ${head(w, h, accent, accent2, id)}
  <defs><filter id="soft-${id}" x="-40%" y="-40%" width="180%" height="180%">
    <feDropShadow dx="0" dy="26" stdDeviation="26" flood-color="#000" flood-opacity="0.65"/>
  </filter></defs>
  ${shape(kind, id, w / 2, h / 2 - 30)}
  ${label(text, w / 2, h - 96, accent)}
</svg>`;
}

function panelSvg({ label: text, palette, index = 0 }) {
  const id = `p${Math.random().toString(36).slice(2, 8)}`;
  const [accent, accent2] = PALETTES[palette];
  const w = 1400;
  const h = 900;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${text}">
  <defs>
    <linearGradient id="bg-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#080A11"/>
      <stop offset="100%" stop-color="#04060A"/>
    </linearGradient>
    <radialGradient id="g1-${id}" cx="22%" cy="18%" r="60%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2-${id}" cx="82%" cy="76%" r="58%">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${accent2}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="line-${id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${accent}" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="dots-${id}" width="46" height="46" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.6" fill="rgba(255,255,255,0.10)"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg-${id})"/>
  <rect width="${w}" height="${h}" fill="url(#dots-${id})"/>
  <rect width="${w}" height="${h}" fill="url(#g1-${id})"/>
  <rect width="${w}" height="${h}" fill="url(#g2-${id})"/>
  <g opacity="0.5">
    <ellipse cx="${w * 0.5}" cy="${h * 0.5}" rx="${w * 0.3}" ry="${h * 0.36}" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1.5"/>
    <ellipse cx="${w * 0.5}" cy="${h * 0.5}" rx="${w * 0.42}" ry="${h * 0.5}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1.5"/>
  </g>
  <rect x="${w * 0.1}" y="${h * 0.5}" width="${w * 0.8}" height="2" fill="url(#line-${id})"/>
  <text x="${w * 0.5}" y="${h * 0.44}" text-anchor="middle" font-family="Inter, system-ui, sans-serif"
    font-size="34" letter-spacing="18" fill="rgba(255,255,255,0.9)">${text}</text>
  <text x="${w * 0.5}" y="${h * 0.44 + 42}" text-anchor="middle" font-family="Inter, system-ui, sans-serif"
    font-size="16" letter-spacing="12" fill="${accent}" opacity="0.8">VAPELAND ${String(index + 1).padStart(2, '0')}</text>
</svg>`;
}

function write(name, contents) {
  const target = join(OUT, name);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

mkdirSync(OUT, { recursive: true });

for (const product of PRODUCTS) write(`product-${product.slug}.svg`, productSvg(product));
for (const brand of BRANDS) write(`brand-${brand.slug}.svg`, panelSvg(brand));
for (const [i, store] of STORES.entries()) write(`store-${store.slug}.svg`, panelSvg({ ...store, index: i + 3 }));
write('banner-1.svg', panelSvg({ label: 'THE NEW STANDARD', palette: 0, index: 0 }));
write('banner-2.svg', panelSvg({ label: 'CURATED DEVICES', palette: 1, index: 1 }));
write('banner-3.svg', panelSvg({ label: 'IN STORE EXPERTISE', palette: 3, index: 2 }));
write('hero-main.svg', panelSvg({ label: 'VAPELAND', palette: 0, index: 4 }));
write('og-default.svg', panelSvg({ label: 'VAPELAND', palette: 1, index: 5 }));

console.log(`Generated artwork for ${PRODUCTS.length} products, ${BRANDS.length} brands and ${STORES.length} stores.`);
