export interface TreeNode {
  depth: number
  name: string
  folder: boolean
}

export function parseTreeNodes(value: string): TreeNode[] {
  const lines = value
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => line.replace(/\t/g, '  '))
  return lines.map((line, i) => {
    const rawName = line.trim()
    const indent = line.length - line.trimStart().length
    const next = lines[i + 1] ?? ''
    return {
      depth: Math.max(0, Math.floor(indent / 2)),
      name: rawName.replace(/\/+$/, ''),
      folder: rawName.endsWith('/') || next.length - next.trimStart().length > indent
    }
  })
}

export function serializeTreeNodes(nodes: TreeNode[]): string {
  return nodes
    .map((node) => {
      const clean = node.name.trim().replace(/\/+$/, '')
      if (!clean) return ''
      const indent = '  '.repeat(Math.max(0, node.depth))
      return `${indent}${clean}${node.folder ? '/' : ''}`
    })
    .filter(Boolean)
    .join('\n')
}

export function insertChildAt(nodes: TreeNode[], parentIndex: number, child: TreeNode): TreeNode[] {
  const next = [...nodes]
  const parentDepth = next[parentIndex]?.depth ?? -1
  let insertAt = parentIndex + 1
  while (insertAt < next.length && next[insertAt].depth > parentDepth) {
    insertAt++
  }
  next.splice(insertAt, 0, { ...child, depth: parentDepth + 1 })
  return next
}

export function addPathToTree(nodes: TreeNode[], rawPath: string): TreeNode[] {
  const trimmed = rawPath.trim().replace(/\\/g, '/')
  if (!trimmed) return nodes
  const trailingSlash = trimmed.endsWith('/')
  const segments = trimmed
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
  if (!segments.length) return nodes

  const next = [...nodes]
  let searchStart = 0
  let searchEnd = next.length

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]
    const isLast = i === segments.length - 1
    const isFolder = !isLast || trailingSlash
    const depth = i

    let foundIndex = -1
    for (let j = searchStart; j < searchEnd; j++) {
      if (next[j].depth === depth && next[j].name === segment && next[j].folder === isFolder) {
        foundIndex = j
        break
      }
      if (depth > 0 && next[j].depth < depth) break
    }

    if (foundIndex === -1) {
      const insertIndex = searchEnd
      next.splice(insertIndex, 0, { depth, name: segment, folder: isFolder })
      foundIndex = insertIndex
      searchEnd = next.length
    }

    if (!isLast) {
      searchStart = foundIndex + 1
      let end = searchStart
      while (end < next.length && next[end].depth > depth) {
        end++
      }
      searchEnd = end
    }
  }

  return next
}
