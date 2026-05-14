import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const iconsDir = path.join(root, 'public', 'icons');

if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true });

// Mosque-themed SVG icon with gold accent
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <!-- Background rounded square -->
  <rect width="512" height="512" rx="80" fill="#1a1d2e"/>
  <!-- Main mosque body -->
  <rect x="136" y="240" width="240" height="176" rx="6" fill="#c9a84c"/>
  <!-- Left wing -->
  <rect x="60" y="300" width="100" height="116" rx="6" fill="#c9a84c"/>
  <!-- Right wing -->
  <rect x="352" y="300" width="100" height="116" rx="6" fill="#c9a84c"/>
  <!-- Ground base -->
  <rect x="40" y="404" width="432" height="68" rx="8" fill="#a8873c"/>
  <!-- Central dome -->
  <ellipse cx="256" cy="240" rx="70" ry="52" fill="#c9a84c"/>
  <rect x="186" y="240" width="140" height="30" fill="#c9a84c"/>
  <!-- Left small dome -->
  <ellipse cx="110" cy="300" rx="40" ry="28" fill="#c9a84c"/>
  <rect x="70" y="300" width="80" height="16" fill="#c9a84c"/>
  <!-- Right small dome -->
  <ellipse cx="402" cy="300" rx="40" ry="28" fill="#c9a84c"/>
  <rect x="362" y="300" width="80" height="16" fill="#c9a84c"/>
  <!-- Minaret left -->
  <rect x="64" y="180" width="18" height="136" rx="4" fill="#c9a84c"/>
  <ellipse cx="73" cy="180" rx="12" ry="18" fill="#c9a84c"/>
  <!-- Minaret right -->
  <rect x="430" y="180" width="18" height="136" rx="4" fill="#c9a84c"/>
  <ellipse cx="439" cy="180" rx="12" ry="18" fill="#c9a84c"/>
  <!-- Crescent moon on top of central dome -->
  <path d="M256 128 C278 118 298 128 298 148 C298 168 278 178 256 168 C270 168 282 158 282 148 C282 138 270 128 256 128Z" fill="#f5d78e"/>
  <!-- Star -->
  <polygon points="256,100 260,112 272,112 263,120 266,132 256,124 246,132 249,120 240,112 252,112" fill="#f5d78e"/>
  <!-- Door -->
  <rect x="230" y="340" width="52" height="76" rx="26 26 4 4" fill="#0d1117" opacity="0.6"/>
</svg>`;

fs.writeFileSync(path.join(iconsDir, 'icon.svg'), svgContent);
console.log('icon.svg created');

// Now convert SVG to PNG using sharp (already in node_modules via Next.js)
let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.log('sharp not available, trying canvas...');
  sharp = null;
}

if (sharp) {
  const svgBuffer = Buffer.from(svgContent);
  
  await sharp(svgBuffer).resize(192, 192).png().toFile(path.join(iconsDir, 'icon-192.png'));
  console.log('icon-192.png created');
  
  await sharp(svgBuffer).resize(512, 512).png().toFile(path.join(iconsDir, 'icon-512.png'));
  console.log('icon-512.png created');
  
  // Apple touch icon (180x180)
  await sharp(svgBuffer).resize(180, 180).png().toFile(path.join(iconsDir, 'apple-touch-icon.png'));
  console.log('apple-touch-icon.png created');
} else {
  console.log('Could not generate PNG icons. Please convert icon.svg manually.');
  process.exit(1);
}

console.log('All icons generated successfully!');
