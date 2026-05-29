const sharp = require('sharp');
const path = require('path');

const assets = path.join(__dirname, '..', 'assets');

async function generate() {
  // icon.png (1024x1024) — app icon
  await sharp(path.join(assets, 'icon.svg'))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(assets, 'icon.png'));
  console.log('✓ icon.png');

  // adaptive-icon.png (1024x1024) — Android adaptive icon
  await sharp(path.join(assets, 'icon.svg'))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(assets, 'adaptive-icon.png'));
  console.log('✓ adaptive-icon.png');

  // favicon.png (48x48) — web favicon
  await sharp(path.join(assets, 'favicon.svg'))
    .resize(48, 48)
    .png()
    .toFile(path.join(assets, 'favicon.png'));
  console.log('✓ favicon.png');

  // splash-icon.png (512x512) — splash screen
  await sharp(path.join(assets, 'splash-icon.svg'))
    .resize(512, 512)
    .png()
    .toFile(path.join(assets, 'splash-icon.png'));
  console.log('✓ splash-icon.png');
}

generate().catch(err => { console.error(err); process.exit(1); });
