import { app } from 'electron'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

interface FileAssociationSpec {
  ext: string
  progId: string
  label: string
  iconFile: string
}

const ASSOCIATIONS: FileAssociationSpec[] = [
  { ext: 'md', progId: 'NoteVault.mdx', label: 'NoteVault Markdown', iconFile: 'mdx.ico' },
  { ext: 'mdx', progId: 'NoteVault.mdx', label: 'NoteVault Markdown', iconFile: 'mdx.ico' },
  { ext: 'docx', progId: 'NoteVault.docx', label: 'NoteVault Word Document', iconFile: 'docx.ico' },
  { ext: 'xlsx', progId: 'NoteVault.xlsx', label: 'NoteVault Spreadsheet', iconFile: 'xlsx.ico' },
  { ext: 'csv', progId: 'NoteVault.csv', label: 'NoteVault CSV Table', iconFile: 'csv.ico' },
  { ext: 'pptx', progId: 'NoteVault.pptx', label: 'NoteVault Presentation', iconFile: 'pptx.ico' },
  {
    ext: 'excalidraw',
    progId: 'NoteVault.excalidraw',
    label: 'NoteVault Whiteboard',
    iconFile: 'excalidraw.ico'
  },
  {
    ext: 'archflow',
    progId: 'NoteVault.archflow',
    label: 'NoteVault ArchFlow Schema',
    iconFile: 'archflow.ico'
  },
  { ext: 'json', progId: 'NoteVault.json', label: 'NoteVault JSON', iconFile: 'json.ico' },
  { ext: 'yaml', progId: 'NoteVault.yaml', label: 'NoteVault YAML', iconFile: 'yaml.ico' },
  { ext: 'yml', progId: 'NoteVault.yaml', label: 'NoteVault YAML', iconFile: 'yaml.ico' },
  { ext: 'sql', progId: 'NoteVault.sql', label: 'NoteVault SQL Query', iconFile: 'sql.ico' },
  { ext: 'env', progId: 'NoteVault.env', label: 'NoteVault Env Config', iconFile: 'env.ico' }
]

function resolveIconsDir(): string | null {
  const candidates = app.isPackaged
    ? [
        join(process.resourcesPath, 'app.asar.unpacked', 'resources', 'icons'),
        join(process.resourcesPath, 'resources', 'icons'),
        join(app.getAppPath(), 'resources', 'icons')
      ]
    : [join(app.getAppPath(), 'resources', 'icons'), join(app.getAppPath(), 'build', 'icons')]

  return candidates.find((dir) => existsSync(join(dir, 'mdx.ico'))) ?? null
}

function resolveAppIcon(iconsDir: string): string {
  const candidates = app.isPackaged
    ? [
        join(iconsDir, '..', 'icon.ico'),
        join(process.resourcesPath, 'app.asar.unpacked', 'resources', 'icon.ico'),
        join(process.resourcesPath, 'resources', 'icon.ico'),
        join(app.getAppPath(), 'resources', 'icon.ico')
      ]
    : [join(app.getAppPath(), 'resources', 'icon.ico'), join(app.getAppPath(), 'build', 'icon.ico')]
  return candidates.find((p) => existsSync(p)) ?? join(iconsDir, 'mdx.ico')
}

async function regAdd(key: string, valueName: string | null, data: string): Promise<void> {
  const args = ['add', key]
  if (valueName === null) {
    args.push('/ve')
  } else {
    args.push('/v', valueName)
  }
  args.push('/t', 'REG_SZ', '/d', data, '/f')
  await execFileAsync('reg.exe', args, { windowsHide: true })
}

async function hasDefaultProgId(ext: string): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync('reg.exe', ['query', `HKCU\\Software\\Classes\\.${ext}`, '/ve'], {
      windowsHide: true
    })
    const match = /REG_SZ\s+(.+)/i.exec(stdout)
    const val = match?.[1]?.trim() ?? ''
    return !!val && val !== '(value not set)'
  } catch {
    return false
  }
}

async function readRegValue(key: string, valueName: string | null): Promise<string> {
  try {
    const args = ['query', key, ...(valueName === null ? ['/ve'] : ['/v', valueName])]
    const { stdout } = await execFileAsync('reg.exe', args, {
      windowsHide: true
    })
    const match = /REG_SZ\s+(.+)/i.exec(stdout)
    const val = match?.[1]?.trim() ?? ''
    return val === '(value not set)' ? '' : val
  } catch {
    return ''
  }
}

export async function registerWindowsFileAssociations(): Promise<void> {
  if (process.platform !== 'win32') return
  const iconsDir = resolveIconsDir()
  if (!iconsDir) return

  const openCommand = app.isPackaged
    ? `"${process.execPath}" "%1"`
    : `"${process.execPath}" "${app.getAppPath()}" "%1"`

  const exeName = basename(process.execPath)
  const appKey = `HKCU\\Software\\Classes\\Applications\\${exeName}`
  const appIconPath = resolveAppIcon(iconsDir)

  const muiCacheKey = 'HKCU\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\Shell\\MuiCache'
  const sentinelIcon = await readRegValue(`${appKey}\\DefaultIcon`, null)
  const sentinelAppIcon = await readRegValue(`${appKey}\\Application`, 'ApplicationIcon')
  const sentinelMuiName = await readRegValue(muiCacheKey, `${process.execPath}.FriendlyAppName`)
  const sentinelCmd = await readRegValue(
    'HKCU\\Software\\Classes\\NoteVault.env\\shell\\open\\command',
    null
  )
  const envIcon = await readRegValue('HKCU\\Software\\Classes\\NoteVault.env\\DefaultIcon', null)
  const mdxIcon = await readRegValue('HKCU\\Software\\Classes\\NoteVault.mdx\\DefaultIcon', null)
  const archflowCmd = await readRegValue(
    'HKCU\\Software\\Classes\\NoteVault.archflow\\shell\\open\\command',
    null
  )
  if (
    envIcon === join(iconsDir, 'env.ico') &&
    mdxIcon === join(iconsDir, 'mdx.ico') &&
    archflowCmd === openCommand &&
    sentinelIcon === appIconPath &&
    sentinelAppIcon === appIconPath &&
    sentinelMuiName === 'NoteVault' &&
    sentinelCmd === openCommand
  ) {
    return
  }

  await regAdd(appKey, 'FriendlyAppName', 'NoteVault')
  await regAdd(`${appKey}\\DefaultIcon`, null, appIconPath)
  await regAdd(`${appKey}\\Application`, 'ApplicationName', 'NoteVault')
  await regAdd(`${appKey}\\Application`, 'ApplicationIcon', appIconPath)
  await regAdd(`${appKey}\\shell\\open`, 'FriendlyAppName', 'NoteVault')
  await regAdd(`${appKey}\\shell\\open\\command`, null, openCommand)

  await regAdd(muiCacheKey, `${process.execPath}.FriendlyAppName`, 'NoteVault').catch(() => undefined)
  await regAdd(muiCacheKey, `${process.execPath}.ApplicationCompany`, 'NoteVault').catch(() => undefined)

  const registeredProgIds = new Set<string>()
  for (const spec of ASSOCIATIONS) {
    const candidateIcon = join(iconsDir, spec.iconFile)
    const iconPath = existsSync(candidateIcon) ? candidateIcon : appIconPath
    if (!existsSync(iconPath)) continue

    if (!registeredProgIds.has(spec.progId)) {
      registeredProgIds.add(spec.progId)
      const progKey = `HKCU\\Software\\Classes\\${spec.progId}`
      await regAdd(progKey, null, spec.label)
      await regAdd(`${progKey}\\DefaultIcon`, null, iconPath)
      await regAdd(`${progKey}\\shell\\open`, 'FriendlyAppName', 'NoteVault')
      await regAdd(`${progKey}\\shell\\open\\command`, null, openCommand)
    }

    const extKey = `HKCU\\Software\\Classes\\.${spec.ext}`
    await regAdd(`${extKey}\\OpenWithProgids`, spec.progId, '')
    await regAdd(`${appKey}\\SupportedTypes`, `.${spec.ext}`, '')
    if (!(await hasDefaultProgId(spec.ext))) {
      await regAdd(extKey, null, spec.progId)
    }
  }

  await execFileAsync('ie4uinit.exe', ['-ClearIconCache'], { windowsHide: true }).catch(() => undefined)
  await execFileAsync('ie4uinit.exe', ['-show'], { windowsHide: true }).catch(() => undefined)
  try {
    await execFileAsync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        'Add-Type -MemberDefinition "[DllImport(\\"shell32.dll\\")] public static extern void SHChangeNotify(int wEventId, int uFlags, IntPtr dwItem1, IntPtr dwItem2);" -Name Win32 -Namespace Shell; [Shell.Win32]::SHChangeNotify(0x08000000, 0, [IntPtr]::Zero, [IntPtr]::Zero)'
      ],
      { windowsHide: true }
    )
  } catch {
    // Ignore if shell notification is unavailable
  }
}
