import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

const WIDTH = 1200
const HEIGHT = 630

async function generateOgImage() {
  const heroPath = path.join(rootDir, 'public', 'images', 'hero-1-1600.webp')
  const logoPath = path.join(rootDir, 'public', 'logo.png')
  const outputPath = path.join(rootDir, 'public', 'og-image.jpg')

  console.log('[OG Generator] Generating 1200x630 social share image...')

  // 1. Prepare base background with subtle blur and brand gradient
  let baseImage
  if (fs.existsSync(heroPath)) {
    baseImage = await sharp(heroPath)
      .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'center' })
      .blur(2)
      .toBuffer()
  } else {
    // Fallback solid teal canvas
    baseImage = await sharp({
      create: {
        width: WIDTH,
        height: HEIGHT,
        channels: 4,
        background: { r: 11, g: 59, b: 69, alpha: 1 },
      },
    })
      .png()
      .toBuffer()
  }

  // 2. Prepare resized logo
  const logoSize = 140
  let logoBuffer = null
  if (fs.existsSync(logoPath)) {
    logoBuffer = await sharp(logoPath)
      .resize(logoSize, logoSize, { fit: 'contain' })
      .png()
      .toBuffer()
  }

  // 3. SVG overlay with brand gradient, framing, typography and gold accents
  const svgOverlay = `
  <svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0B3B45" stop-opacity="0.88"/>
        <stop offset="45%" stop-color="#0F525E" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="#072228" stop-opacity="0.94"/>
      </linearGradient>

      <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#F59E0B"/>
        <stop offset="50%" stop-color="#FDE047"/>
        <stop offset="100%" stop-color="#F59E0B"/>
      </linearGradient>

      <linearGradient id="cardGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="rgba(255, 255, 255, 0.08)"/>
        <stop offset="100%" stop-color="rgba(0, 0, 0, 0.35)"/>
      </linearGradient>

      <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.6"/>
      </filter>

      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over"/>
      </filter>
    </defs>

    <!-- Overall gradient tint -->
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bgGrad)"/>

    <!-- Subtle outer gold decorative line -->
    <rect x="24" y="24" width="${WIDTH - 48}" height="${HEIGHT - 48}" rx="20" fill="none" stroke="url(#goldGrad)" stroke-width="1.5" stroke-opacity="0.3"/>

    <!-- Centered Glass Card -->
    <rect x="100" y="45" width="1000" height="540" rx="32" fill="url(#cardGrad)" stroke="rgba(253, 224, 71, 0.4)" stroke-width="1.5" filter="url(#dropShadow)"/>

    <!-- Top Badge -->
    <g transform="translate(600, 95)">
      <rect x="-170" y="-18" width="340" height="36" rx="18" fill="rgba(11, 59, 69, 0.9)" stroke="#F59E0B" stroke-width="1.5"/>
      <text x="0" y="5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="800" fill="#FDE047" letter-spacing="3" text-anchor="middle">PREMIUM TRANSFERS &amp; TOURS</text>
    </g>

    <!-- Logo Frame Backdrop (circular glow) -->
    <circle cx="600" cy="205" r="76" fill="rgba(11, 59, 69, 0.9)" stroke="url(#goldGrad)" stroke-width="2.5" filter="url(#dropShadow)"/>

    <!-- Main Title -->
    <text x="600" y="340" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="52" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">
      Submarina Trips
    </text>

    <!-- Subtitle -->
    <text x="600" y="388" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="24" font-weight="600" fill="#FDE047" text-anchor="middle" letter-spacing="0.5">
      Private Transfers &amp; Tours in Egypt
    </text>

    <!-- Divider Line -->
    <line x1="420" y1="416" x2="780" y2="416" stroke="url(#goldGrad)" stroke-width="2" stroke-opacity="0.7"/>

    <!-- Location & Value Badges -->
    <g transform="translate(600, 470)">
      <!-- Badge 1: Destinations -->
      <g transform="translate(-290, 0)">
        <rect x="-120" y="-18" width="240" height="36" rx="18" fill="rgba(15, 82, 94, 0.75)" stroke="rgba(255, 255, 255, 0.2)" stroke-width="1"/>
        <text x="0" y="5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="600" fill="#FFFFFF" text-anchor="middle">Luxor · Aswan · Red Sea</text>
      </g>

      <!-- Badge 2: Licensed -->
      <g transform="translate(0, 0)">
        <rect x="-120" y="-18" width="240" height="36" rx="18" fill="rgba(15, 82, 94, 0.75)" stroke="rgba(255, 255, 255, 0.2)" stroke-width="1"/>
        <text x="0" y="5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="600" fill="#FFFFFF" text-anchor="middle">Licensed Tourism Drivers</text>
      </g>

      <!-- Badge 3: Direct USD -->
      <g transform="translate(290, 0)">
        <rect x="-120" y="-18" width="240" height="36" rx="18" fill="rgba(15, 82, 94, 0.75)" stroke="rgba(255, 255, 255, 0.2)" stroke-width="1"/>
        <text x="0" y="5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="600" fill="#FFFFFF" text-anchor="middle">Fixed Cash USD · No Deposit</text>
      </g>
    </g>

    <!-- Bottom URL Footnote -->
    <text x="600" y="545" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="15" font-weight="500" fill="rgba(255, 255, 255, 0.65)" text-anchor="middle" letter-spacing="1">
      submarinatrips.com
    </text>
  </svg>
  `

  const composites = [
    {
      input: Buffer.from(svgOverlay),
      top: 0,
      left: 0,
    },
  ]

  // Add the logo in center of the circular frame (cx=600, cy=205 -> top = 205 - 70 = 135, left = 600 - 70 = 530)
  if (logoBuffer) {
    composites.push({
      input: logoBuffer,
      top: 135,
      left: 530,
    })
  }

  // Composite and save as progressive JPEG at quality 88
  await sharp(baseImage)
    .composite(composites)
    .jpeg({
      quality: 88,
      progressive: true,
      mozjpeg: true,
    })
    .toFile(outputPath)

  // Verify dimensions
  const metadata = await sharp(outputPath).metadata()
  console.log(`[OG Generator] Successfully generated: ${outputPath}`)
  console.log(`[OG Generator] Dimensions: ${metadata.width}x${metadata.height}, format: ${metadata.format}, progressive: ${metadata.isProgressive}`)

  if (metadata.width !== WIDTH || metadata.height !== HEIGHT) {
    throw new Error(`Expected dimensions ${WIDTH}x${HEIGHT}, but got ${metadata.width}x${metadata.height}`)
  }
}

generateOgImage().catch((err) => {
  console.error('[OG Generator] Error generating OG image:', err)
  process.exit(1)
})
