import { ipcMain, shell, type BrowserWindow } from 'electron'
import {
  buildArchFlowShareFetchUrls,
  parseArchFlowDocument,
  validateHttpUrl,
  type ArchFlowDocument
} from '../shared/archflow'

const MAX_SHARE_RESPONSE_BYTES = 20 * 1024 * 1024
const SHARE_FETCH_TIMEOUT_MS = 15_000

export type FetchArchFlowShareResult =
  | { ok: true; document: ArchFlowDocument }
  | { ok: false; error: string }

export type OpenExternalUrlResult = { ok: true } | { ok: false; error: string }

/**
 * Fetch and validate an ArchFlow share snapshot from an http/https share URL.
 */
export async function fetchArchFlowShare(
  rawUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<FetchArchFlowShareResult> {
  let validatedUrl: string
  let candidates: string[]
  try {
    validatedUrl = validateHttpUrl(rawUrl)
    candidates = buildArchFlowShareFetchUrls(validatedUrl)
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Enter a valid http:// or https:// URL.'
    }
  }

  let lastError = 'Could not fetch ArchFlow schema from share URL.'
  for (const candidate of candidates) {
    try {
      const response = await fetchImpl(candidate, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        redirect: 'follow',
        signal: AbortSignal.timeout(SHARE_FETCH_TIMEOUT_MS)
      })
      if (!response.ok) {
        lastError = `Share server returned ${response.status} ${response.statusText || 'error'}.`
        continue
      }
      const contentLength = Number(response.headers?.get('content-length'))
      if (Number.isFinite(contentLength) && contentLength > MAX_SHARE_RESPONSE_BYTES) {
        return { ok: false, error: 'ArchFlow share response exceeds the 20 MB limit.' }
      }
      let text: string
      if (response.body) {
        const reader = response.body.getReader()
        const chunks: Uint8Array[] = []
        let totalBytes = 0
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          totalBytes += value.byteLength
          if (totalBytes > MAX_SHARE_RESPONSE_BYTES) {
            await reader.cancel().catch(() => undefined)
            return { ok: false, error: 'ArchFlow share response exceeds the 20 MB limit.' }
          }
          chunks.push(value)
        }
        text = Buffer.concat(chunks, totalBytes).toString('utf8')
      } else {
        text = await response.text()
        if (Buffer.byteLength(text, 'utf8') > MAX_SHARE_RESPONSE_BYTES) {
          return { ok: false, error: 'ArchFlow share response exceeds the 20 MB limit.' }
        }
      }
      const doc = parseArchFlowDocument(text)
      return {
        ok: true,
        document: {
          ...doc,
          shareUrl: doc.shareUrl ?? validatedUrl,
          syncedAt: new Date().toISOString()
        }
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : lastError
    }
  }

  return { ok: false, error: lastError }
}

/**
 * Validate an http/https URL and open it in the user's system browser.
 */
export async function openExternalUrl(
  rawUrl: string,
  openFn: (url: string) => Promise<void> = (url) => shell.openExternal(url)
): Promise<OpenExternalUrlResult> {
  try {
    const validated = validateHttpUrl(rawUrl)
    await openFn(validated)
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not open external URL.'
    }
  }
}

export function registerArchFlowIpc(getMainWindow: () => BrowserWindow | null): void {
  ipcMain.handle('archflow:fetch-share', async (event, url: unknown) => {
    if (event.sender !== getMainWindow()?.webContents || typeof url !== 'string') {
      return { ok: false, error: 'Invalid ArchFlow share request.' } satisfies FetchArchFlowShareResult
    }
    return fetchArchFlowShare(url)
  })

  ipcMain.handle('archflow:open-external-url', async (event, url: unknown) => {
    if (event.sender !== getMainWindow()?.webContents || typeof url !== 'string') {
      return { ok: false, error: 'Invalid external URL request.' } satisfies OpenExternalUrlResult
    }
    return openExternalUrl(url)
  })
}
