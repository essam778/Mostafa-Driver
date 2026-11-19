const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function run() {
  console.log('Optimizing logo and favicons...');
  const svgBuffer = fs.readFileSync('public/logo.svg');

  // Generate webp logo for navbar / footer (160x160)
  const logoWebp = await sharp(svgBuffer)
    .resize(160, 160)
    .webp({ quality: 85 })
    .toBuffer();
  fs.writeFileSync('public/logo.webp', logoWebp);
  console.log('Generated public/logo.webp:', logoWebp.length, 'bytes');

  // Generate crisp png logo (192x192 for PWA)
  const logo192 = await sharp(svgBuffer)
    .resize(192, 192)
    .png({ quality: 90, compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync('public/logo-192.png', logo192);
  console.log('Generated public/logo-192.png:', logo192.length, 'bytes');

  // Generate 512x512 for PWA
  const logo512 = await sharp(svgBuffer)
    .resize(512, 512)
    .png({ quality: 90, compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync('public/logo-512.png', logo512);
  console.log('Generated public/logo-512.png:', logo512.length, 'bytes');

  // Generate 48x48 favicon.png
  const favPng = await sharp(svgBuffer)
    .resize(48, 48)
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync('public/favicon.png', favPng);
  console.log('Generated public/favicon.png:', favPng.length, 'bytes');

  // Generate 32x32 favicon.ico
  const favIco = await sharp(svgBuffer)
    .resize(32, 32)
    .png()
    .toBuffer();
  fs.writeFileSync('public/favicon.ico', favIco);
  console.log('Generated public/favicon.ico:', favIco.length, 'bytes');

  // Optimize hero images in public/images
  console.log('\nOptimizing hero images...');
  const heroFiles = ['hero-1.webp', 'hero-2.jpg', 'hero-3.jpg', 'hero-4.jpeg', 'hero-5.jpg'];
  for (const file of heroFiles) {
    const inputPath = path.join('public/images', file);
    if (!fs.existsSync(inputPath)) continue;
    const baseName = path.parse(file).name;
    const outputPath = path.join('public/images', `${baseName}.webp`);
    
    const buffer = await sharp(inputPath)
      .resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6 })
      .toBuffer();

    fs.writeFileSync(outputPath, buffer);
    console.log(`Optimized ${outputPath}:`, buffer.length, 'bytes');
  }

  console.log('\nAsset optimization completed successfully!');
}

run().catch(console.error);
