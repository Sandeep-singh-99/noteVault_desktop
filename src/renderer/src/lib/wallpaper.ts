import { useSyncExternalStore } from 'react'

// Keep the image outside localStorage so slider changes never rewrite image data.
function wallpaperFile(file?: File | null): Promise<File | null> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('notevault.appearance', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('images')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('images', file === undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore('images')
      const read = file === undefined ? store.get('wallpaper') : null
      if (file === null) store.delete('wallpaper')
      else if (file) store.put(file, 'wallpaper')
      tx.oncomplete = () => resolve(read ? (read.result ?? null) : (file ?? null))
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

const listeners = new Set<() => void>()
let state = { url: '', busy: false, error: '' }
function update(patch: Partial<typeof state>): void {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function useWallpaper(): typeof state {
  return useSyncExternalStore(subscribe, () => state)
}

export async function setWallpaper(file?: File | null): Promise<void> {
  if (state.busy) return
  update({ busy: true, error: '' })
  let url = ''
  try {
    const image = file === undefined ? await wallpaperFile() : file
    if (image) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(image.type)) {
        throw new Error('Invalid format')
      }
      url = URL.createObjectURL(image)
      const preview = new Image()
      preview.src = url
      await preview.decode()
    }
    if (file !== undefined) await wallpaperFile(file)
    const root = document.documentElement
    root.style.setProperty('--nv-wallpaper', url ? `url("${url}")` : '')
    root.toggleAttribute('data-wallpaper', !!url)
    if (state.url) URL.revokeObjectURL(state.url)
    update({ url, busy: false })
  } catch {
    if (url) URL.revokeObjectURL(url)
    update({
      busy: false,
      error: file
        ? 'Could not save this image. Try a different PNG, JPEG or WebP.'
        : 'Could not access the saved wallpaper.'
    })
  }
}
