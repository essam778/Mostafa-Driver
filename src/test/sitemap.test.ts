import { describe, it, expect } from 'vitest'

// Node built-ins for sitemap file inspection in Vitest runner
declare const require: (mod: string) => {
  existsSync: (p: string) => boolean
  readFileSync: (p: string, enc: string) => string
  resolve: (...args: string[]) => string
}
declare const process: { cwd: () => string }

const fs = require('fs') as {
  existsSync: (p: string) => boolean
  readFileSync: (p: string, enc: string) => string
}
const path = require('path') as {
  resolve: (...args: string[]) => string
}

describe('Sitemap & Canonical URL Integrity', () => {
  const sitemapPath = path.resolve(process.cwd(), 'public/sitemap.xml')

  it('verifies public/sitemap.xml exists and is valid XML', () => {
    expect(fs.existsSync(sitemapPath)).toBe(true)
    const content = fs.readFileSync(sitemapPath, 'utf-8')
    expect(content).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(content).toContain('<urlset')
    expect(content).toContain('</urlset>')
  })

  it('verifies public/sitemap.xml contains only valid https://www.submarinatrips.com/... URLs with no non-www URLs', () => {
    const content = fs.readFileSync(sitemapPath, 'utf-8')

    // Extract all <loc> values
    const locMatches = (Array.from(content.matchAll(/<loc>(.*?)<\/loc>/g)) as RegExpMatchArray[]).map(
      (m) => m[1] as string
    )
    expect(locMatches.length).toBeGreaterThan(0)

    // Extract all xhtml:link href values
    const hrefMatches = (
      Array.from(content.matchAll(/<xhtml:link[^>]*href="(.*?)"/g)) as RegExpMatchArray[]
    ).map((m) => m[1] as string)
    expect(hrefMatches.length).toBeGreaterThan(0)

    const allUrls = [...locMatches, ...hrefMatches]

    // Verify non-empty
    expect(allUrls.length).toBeGreaterThanOrEqual(100)

    // 1. Every URL MUST start with https://www.submarinatrips.com/
    for (const url of allUrls) {
      expect(url.startsWith('https://www.submarinatrips.com/')).toBe(true)
    }

    // 2. Zero non-www URLs (e.g. https://submarinatrips.com without www)
    const nonWwwUrls = allUrls.filter(
      (url) => url.startsWith('https://submarinatrips.com') || url.includes('://submarinatrips.com')
    )
    expect(nonWwwUrls).toEqual([])

    // 3. Zero non-www occurrences in raw XML content as well
    const nonWwwInRawXml = content.match(/https:\/\/submarinatrips\.com/g)
    expect(nonWwwInRawXml).toBeNull()
  })

  it('verifies public/sitemap.xml contains no trailing brackets (]) and no malformed URLs', () => {
    const content = fs.readFileSync(sitemapPath, 'utf-8')

    // 1. Check for specific malformed slug "luxor-aswan]"
    expect(content.includes('luxor-aswan]')).toBe(false)

    // 2. Extract all URLs from sitemap
    const locMatches = (Array.from(content.matchAll(/<loc>(.*?)<\/loc>/g)) as RegExpMatchArray[]).map(
      (m) => m[1] as string
    )
    const hrefMatches = (
      Array.from(content.matchAll(/<xhtml:link[^>]*href="(.*?)"/g)) as RegExpMatchArray[]
    ).map((m) => m[1] as string)
    const allUrls = [...locMatches, ...hrefMatches]

    // 3. Ensure NO url contains trailing or embedded bracket ']'
    const bracketUrls = allUrls.filter((url) => url.includes(']'))
    expect(bracketUrls).toEqual([])

    // 4. Validate URL syntax against strict regex
    const validUrlRegex = /^https:\/\/www\.submarinatrips\.com(\/[a-z0-9\-_]*)*$/
    for (const url of allUrls) {
      expect(url).toMatch(validUrlRegex)
      expect(url.endsWith(']')).toBe(false)
      expect(url.endsWith(')')).toBe(false)
      expect(url.endsWith('}')).toBe(false)
    }
  })
})
