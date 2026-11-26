// scripts/generateSitemap.js
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const BASE_URL = 'https://www.submarinatrips.com'
const LANGUAGES = ['en', 'de', 'fr', 'zh', 'it', 'es', 'ar']
const TODAY = new Date().toISOString().split('T')[0]

const ROUTES = [
  'luxor-aswan',
  'luxor-hurghada',
  'luxor-marsa-alam',
  'aswan-marsa-alam',
  'luxor-cairo',
  'aswan-airport',
  'luxor-airport',
  'hurghada-airport',
  'hurghada-luxor-day-trip',
  'luxor-over-day-tour',
  'aswan-over-day-tour',
  'luxor-aswan-temple-route',
  'luxor-hot-air-balloon',
]

const STATIC_PAGES = [
  '',
  '/book',
  '/privacy',
  '/terms',
]

const allPagePaths = [
  ...STATIC_PAGES,
  ...ROUTES.map((slug) => `/trips/${slug.replace(/[\]\)\}\s]+$/, '')}`),
]

function generateSitemapXml() {
  const urls = []

  for (const pagePath of allPagePaths) {
    for (const lang of LANGUAGES) {
      const loc = `${BASE_URL}/${lang}${pagePath}`
      const isHome = pagePath === ''
      const isTrip = pagePath.startsWith('/trips/')
      const priority = isHome ? '1.0' : isTrip ? '0.9' : '0.7'
      const changefreq = isHome || isTrip ? 'daily' : 'monthly'

      const hreflangs = LANGUAGES.map(
        (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${BASE_URL}/${l}${pagePath}"/>`
      )
      hreflangs.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}/en${pagePath}"/>`
      )

      urls.push(`  <url>
    <loc>${loc}</loc>
${hreflangs.join('\n')}
    <lastmod>${TODAY}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`)
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
}

const sitemapContent = generateSitemapXml()
const targetPath = path.resolve(__dirname, '../public/sitemap.xml')
fs.writeFileSync(targetPath, sitemapContent, 'utf-8')
console.log(`[Sitemap Generator] Successfully generated sitemap.xml with ${allPagePaths.length * LANGUAGES.length} localized URLs at ${targetPath}`)
