import { readFileSync, writeFileSync } from 'fs';
import sharp from 'sharp';

const svgBuffer = readFileSync('public/favicon.svg');

const icons = [
  { name: 'public/pwa-192x192.png', size: 192 },
  { name: 'public/pwa-512x512.png', size: 512 },
  { name: 'public/apple-touch-icon-180x180.png', size: 180 },
];

for (const icon of icons) {
  await sharp(svgBuffer)
    .resize(icon.size, icon.size)
    .png()
    .toFile(icon.name);
  console.log(`Created ${icon.name}`);
}

// Maskable icon: add extra padding (safe zone is inner 80%)
const maskableSize = 512;
const iconSize = Math.round(maskableSize * 0.7); // icon within safe zone
const offset = Math.round((maskableSize - iconSize) / 2);

const resizedIcon = await sharp(svgBuffer)
  .resize(iconSize, iconSize)
  .png()
  .toBuffer();

await sharp({
  create: {
    width: maskableSize,
    height: maskableSize,
    channels: 4,
    background: { r: 37, g: 99, b: 235, alpha: 1 } // #2563EB
  }
})
  .composite([{ input: resizedIcon, left: offset, top: offset }])
  .png()
  .toFile('public/maskable-icon-512x512.png');

console.log('Created public/maskable-icon-512x512.png');
console.log('All icons generated!');
