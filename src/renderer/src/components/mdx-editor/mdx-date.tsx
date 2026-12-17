import { useState, type JSX } from 'react'
import { CalendarDays, Clock3, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DialogClose } from '@/components/ui/dialog'
import { localStamp, readStamp } from './date-time'

export function DateStamp({ value, edit }: { value: string; edit?: () => void }): JSX.Element {
  const stamp = readStamp(value)
  const content = stamp ? (
    <time dateTime={value.trim()} className="nv-stamp">
      {stamp.date && (
        <span>
          <CalendarDays size={16} aria-hidden="true" />
          {stamp.instant.toLocaleDateString(undefined, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC'
          })}
        </span>
      )}
      {stamp.time && (
        <span>
          <Clock3 size={15} aria-hidden="true" />
          {stamp.instant.toLocaleTimeString(undefined, {
            hour: 'numeric',
            minute: '2-digit',
            timeZone: 'UTC'
          })}
        </span>
      )}
      {edit && <Pencil size={13} aria-hidden="true" />}
    </time>
  ) : (
    <span>Invalid date or time</span>
  )
  return edit ? (
    <button className="nv-stamp-edit" type="button" title="Edit date and time" onClick={edit}>
      {content}
    </button>
  ) : (
    content
  )
}

const modes = ['Date & time', 'Date', 'Time'] as const
export function DatePicker({
  initial,
  finish
}: {
  initial: string
  finish: (value: string) => void
}): JSX.Element {
  const [now] = useState(() => localStamp(new Date()))
  const existing = readStamp(initial)
  const [date, setDate] = useState(existing?.date || now.slice(0, 10))
  const [time, setTime] = useState(existing?.time || now.slice(11))
  const [mode, setMode] = useState<(typeof modes)[number]>(
    existing && !existing.date ? 'Time' : existing && !existing.time ? 'Date' : 'Date & time'
  )
  const value = mode === 'Date' ? date : mode === 'Time' ? time : date + 'T' + time
  const valid = !!readStamp(value)
  function shortcut(offset: number): void {
    const current = new Date()
    current.setDate(current.getDate() + offset)
    const stamp = localStamp(current)
    setDate(stamp.slice(0, 10))
    if (!offset) setTime(stamp.slice(11))
  }
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) finish(value)
      }}
    >
      <div className="flex rounded-lg bg-muted p-1" role="group" aria-label="Display format">
        {modes.map((option) => (
          <Button
            key={option}
            type="button"
            variant="ghost"
            size="sm"
            className="flex-1 text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
            aria-pressed={mode === option}
            onClick={() => setMode(option)}
          >
            {option}
          </Button>
        ))}
      </div>
      <div className="nv-date-fields">
        {mode !== 'Time' && (
          <label>
            Date
            <input
              type="date"
              required
              max="9999-12-31"
              min="0001-01-01"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        )}
        {mode !== 'Date' && (
          <label>
            Time
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        )}
      </div>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => shortcut(0)}>
          {mode === 'Date' ? 'Today' : 'Now'}
        </Button>
        {mode !== 'Time' && (
          <Button type="button" size="sm" variant="outline" onClick={() => shortcut(1)}>
            Tomorrow
          </Button>
        )}
      </div>
      <div
        className="flex min-h-14 items-center justify-center rounded-lg bg-muted"
        aria-live="polite"
      >
        {valid ? (
          <DateStamp value={value} />
        ) : (
          <span className="text-muted-foreground">Choose a valid date or time</span>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button type="button" variant="ghost" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!valid}>
          {initial ? 'Save changes' : 'Insert'}
        </Button>
      </div>
    </form>
  )
}
