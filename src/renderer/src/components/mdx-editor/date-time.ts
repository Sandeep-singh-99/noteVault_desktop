export function localStamp(now: Date): string {
  const two = (part: number): string => String(part).padStart(2, '0')
  return (
    now.getFullYear() +
    '-' +
    two(now.getMonth() + 1) +
    '-' +
    two(now.getDate()) +
    'T' +
    two(now.getHours()) +
    ':' +
    two(now.getMinutes())
  )
}

// These are wall-clock values. Format the chosen fields without applying a timezone shift.
export function readStamp(value: string): { date: string; time: string; instant: Date } | null {
  const match = /^(?:(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?|(\d{2}:\d{2}))$/.exec(value.trim())
  if (!match) return null
  const date = match[1] ?? ''
  const time = match[2] ?? match[3] ?? ''
  const iso = (date || '2000-01-01') + 'T' + (time || '00:00') + ':00.000Z'
  const instant = new Date(iso)
  if (
    !Number.isFinite(instant.getTime()) ||
    instant.toISOString() !== iso ||
    date.startsWith('0000')
  )
    return null
  return { date, time, instant }
}
