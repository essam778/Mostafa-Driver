import { lazy, ComponentType } from 'react'

const CHUNK_RELOAD_KEY = 'submarina_chunk_reload'
const RELOAD_COOLDOWN_MS = 30_000

export function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '')
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('ChunkLoadError')
  )
}

function tryOneTimeChunkReload(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0')
    const now = Date.now()
    if (!lastReload || now - lastReload > RELOAD_COOLDOWN_MS) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now))
      window.location.reload()
      return true
    }
  } catch {
    // sessionStorage unavailable
  }
  return false
}

/**
 * Retries a dynamic import on transient network failures and performs a single
 * guarded page reload if a stale deployment chunk is requested.
 */
export async function importWithRetry<T>(
  importer: () => Promise<T>,
  retries = 2,
  delayMs = 400
): Promise<T> {
  let lastError: unknown

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await importer()
    } catch (err) {
      lastError = err
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)))
      }
    }
  }

  if (isChunkLoadError(lastError) && tryOneTimeChunkReload()) {
    return new Promise<T>(() => {
      // Keep promise pending while browser reloads
    })
  }

  throw lastError
}

/**
 * React.lazy wrapper with automatic network retry and stale-chunk reload recovery.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(() => importWithRetry(importer))
}
