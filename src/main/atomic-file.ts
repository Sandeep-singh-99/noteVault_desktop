import { randomUUID } from 'node:crypto'
import { rename, rm } from 'node:fs/promises'

export async function replaceFile(
  path: string,
  write: (temporary: string) => Promise<unknown>
): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    await write(temporary)
    await rename(temporary, path)
  } finally {
    await rm(temporary, { force: true }).catch(() => undefined)
  }
}
