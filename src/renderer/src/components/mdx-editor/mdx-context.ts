import { createContext } from 'react'
import type { Note } from '@/pages/dashboard/notes'
import type { SlashCommand } from './slash-commands'

export interface VaultLinks {
  notes: Note[]
  openNote: (note: Note) => void
}
export type Insert = (payload?: string) => void
export const VaultContext = createContext<VaultLinks>({ notes: [], openNote: () => {} })
export const RecentContext = createContext<readonly SlashCommand['id'][]>([])
export const InsertContext = createContext<
  (command: SlashCommand, insert: Insert, initial?: string) => void
>((_, insert) => insert())
