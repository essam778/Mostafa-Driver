/**
 * Pure function to generate a clean, URL-safe slug from a route name.
 * - Lowercases the input.
 * - Converts whitespace, symbols (including ↔, <>, /\, :, _, and common punctuation) to '-'.
 * - Strips anything not matching [a-z0-9-].
 * - Collapses consecutive dashes into a single dash and trims leading/trailing dashes.
 * - If the resulting slug is empty (e.g. non-Latin characters only), generates a timestamped fallback.
 * - If the slug conflicts with an existing slug in the destinations list, appends an incremented suffix (-2, -3, ...).
 */
export function makeSlug(name: string, existingSlugs: string[] | Set<string> = []): string {
  const existingSet = existingSlugs instanceof Set ? existingSlugs : new Set(existingSlugs)

  let base = (name || '')
    .toLowerCase()
    .replace(/[\s\t\n\r↔<>\/\\_:]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  if (!base) {
    base = `route-${Date.now()}`
  }

  if (!existingSet.has(base)) {
    return base
  }

  let counter = 2
  while (existingSet.has(`${base}-${counter}`)) {
    counter++
  }
  return `${base}-${counter}`
}
