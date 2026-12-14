import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'

test('downloads updates without installing on quit and waits for saves before installation', async (t) => {
  const electronMock =
    'data:text/javascript,' +
    encodeURIComponent(`
    export const app = { isPackaged: true, getVersion: () => '1.0.0' }
    export const handlers = new Map()
    export const ipcMain = { handle: (name, handler) => handlers.set(name, handler) }
  `)
  const updaterMock =
    'data:text/javascript,' +
    encodeURIComponent(`
    import { EventEmitter } from 'node:events'
    export const updater = new EventEmitter()
    updater.installs = 0
    updater.checkForUpdates = async () => {
      const release = { version: '1.0.1' }
      updater.emit('update-available', release)
      const downloadPromise = Promise.resolve().then(() => updater.emit('update-downloaded', release))
      return { downloadPromise }
    }
    updater.quitAndInstall = () => { updater.installs++ }
    export default { autoUpdater: updater }
  `)
  const imports = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.endsWith('/updates.ts')) {
        if (specifier === 'electron') return { url: electronMock, shortCircuit: true }
        if (specifier === 'electron-updater') return { url: updaterMock, shortCircuit: true }
      }
      return next(specifier, context)
    }
  })
  t.after(() => imports.deregister())
  const previousAppImage = process.env.APPIMAGE
  if (process.platform === 'linux') process.env.APPIMAGE = '/tmp/NoteVault.AppImage'
  t.after(() => {
    if (previousAppImage === undefined) delete process.env.APPIMAGE
    else process.env.APPIMAGE = previousAppImage
  })
  const { registerUpdates } = (await import(
    new URL('./updates.ts', import.meta.url).href
  )) as typeof import('./updates')
  const { handlers } = await import(electronMock)
  const { updater } = await import(updaterMock)
  const window = {
    isDestroyed: () => false,
    webContents: { send: () => {} }
  } as unknown as import('electron').BrowserWindow
  const event = { sender: window.webContents }
  const saved = Promise.withResolvers<void>()
  let failSave = true
  const check = registerUpdates(
    () => window,
    async () => {
      if (failSave) throw new Error('Could not save the vault.')
      await saved.promise
    }
  )

  assert.equal(updater.autoDownload, true)
  assert.equal(updater.autoInstallOnAppQuit, false)
  await assert.rejects(handlers.get('updates:restart')({ sender: {} }), /NoteVault window/)
  assert.equal((await handlers.get('updates:restart')(event)).ok, false)
  assert.equal((await check()).status, 'ready')
  assert.match((await handlers.get('updates:restart')(event)).error, /save the vault/)
  assert.equal(updater.installs, 0)

  failSave = false
  const restart = handlers.get('updates:restart')(event)
  assert.equal(handlers.get('updates:get-state')(event).status, 'installing')
  assert.equal((await handlers.get('updates:restart')(event)).ok, false)
  assert.equal(updater.installs, 0)
  saved.resolve()
  assert.deepEqual(await restart, { ok: true })
  assert.equal(updater.installs, 1)
})
