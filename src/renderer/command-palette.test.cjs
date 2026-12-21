// After npm run build, run electron src/renderer/command-palette.test.cjs.
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { app, BrowserWindow } = require('electron')

async function testPalette() {
  // No preload or persistent partition. The renderer uses its built-in sample notes.
  const win = new BrowserWindow({
    show: false,
    webPreferences: { partition: 'command-palette-test', backgroundThrottling: false }
  })
  const page = win.webContents
  const evaluate = (source) => page.executeJavaScript(source)
  const waitFor = async (condition) => {
    const deadline = Date.now() + 5000
    while (!(await evaluate(condition))) {
      const error = await evaluate(
        'document.body.innerText.includes("Unexpected Application Error")'
      )
      if (error) throw new Error(await evaluate('document.body.innerText.slice(0, 300)'))
      assert.ok(Date.now() < deadline, 'Timed out waiting for ' + condition)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }
  await win.loadFile(join(__dirname, '../../out/renderer/index.html'))
  await waitFor('!!document.querySelector(".wps-titlebar")')
  assert.equal(
    await evaluate('!!document.querySelector(".wps-titlebar [aria-label=\'Global search\']")'),
    false
  )
  await waitFor('!!document.querySelector(".wps-home-search input")')
  const press = async (key, ctrlKey = false) => {
    await evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {
      key: ${JSON.stringify(key)}, ctrlKey: ${ctrlKey}, bubbles: true, cancelable: true
    }))`)
  }
  assert.equal(
    await evaluate('!!document.querySelector(".wps-titlebar [aria-label^=Settings]")'),
    false
  )
  await evaluate('document.querySelector("[aria-label=Settings]").click()')
  await waitFor('!!document.querySelector(".vault-settings")')
  await press('Escape')
  await waitFor('!document.querySelector(".vault-settings")')
  await press(',', true)
  await waitFor('!!document.querySelector(".vault-settings")')
  await press('Escape')
  await waitFor('!document.querySelector(".vault-settings")')
  await press('k', true)
  await waitFor('document.activeElement.matches("[cmdk-input]")')
  await page.insertText('no-such-command-7642')
  await waitFor('!!document.querySelector("[cmdk-empty]")')
  await press('Escape')
  await waitFor('!document.querySelector("[cmdk-root]")')
  await press('k', true)
  await waitFor('document.activeElement.matches("[cmdk-input]") && !document.activeElement.value')
  await page.insertText('Open Settings')
  await waitFor(
    'document.querySelector("[cmdk-item][aria-selected=true]")?.textContent.includes("Open Settings")'
  )
  await press('Enter')
  await waitFor(
    '!!document.querySelector(".vault-settings") && !document.querySelector("[cmdk-root]")'
  )
  console.log('Command palette passed')
}

app
  .whenReady()
  .then(testPalette)
  .then(() => app.exit(0))
  .catch((error) => {
    console.error(error)
    app.exit(1)
  })
