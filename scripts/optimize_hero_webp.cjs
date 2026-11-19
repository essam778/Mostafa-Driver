const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function run() {
  const heroFiles = ['hero-2.jpg', 'hero-3.jpg', 'hero-4.jpeg', 'hero-5.jpg'];
  for (const file of heroFiles) {
    const inputPath = path.join('public/images', file);
    if (!fs.existsSync(inputPath)) continue;
    const baseName = path.parse(file).name;
    const outputPath = path.join('public/images', `${baseName}.webp`);
    
    const buffer = await sharp(inputPath)
      .resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 78, effort: 6 })
      .toBuffer();

    fs.writeFileSync(outputPath, buffer);
    console.log(`Optimized ${outputPath}:`, buffer.length, 'bytes');
  }
}

run().catch(console.error);
