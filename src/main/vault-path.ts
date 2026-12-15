import { lstat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

export async function vaultFilePath(root: string, file: string, internal = false): Promise<string> {
  const fullPath = resolve(root, file)
  const relativePath = relative(root, fullPath)
  const parts = relativePath.split(sep)
  if (
    isAbsolute(file) ||
    isAbsolute(relativePath) ||
    !parts[0] ||
    parts[0] === '..' ||
    (process.platform === 'win32' && relativePath.includes(':')) ||
    (!internal && parts[0].toLowerCase() === '.notevault')
  ) {
    throw new Error('A vault file path is outside its allowed location.')
  }
  let current = root
  for (const part of parts) {
    current = join(current, part)
    try {
      if ((await lstat(current)).isSymbolicLink())
        throw new Error('Vault files cannot use symbolic links.')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') break
      throw error
    }
  }
  return fullPath
}
