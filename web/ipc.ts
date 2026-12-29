export type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13
export type LoadRequest = {mode: 'choose'} | {mode: 'reload', session: number, off: string[]}
export type LoadEvent = {operation: number} & (
  | {type: 'start', name: string}
  | {type: 'stage', stage: Stage}
)
export type ReadError = 'read' | 'not_save' | 'corrupt' | 'category' | 'table' | 'stale' | 'unknown'
export type LoadFailure = {kind: ReadError | 'timeout' | 'busy', stage: Stage}
export type LoadReply = {operation: number, name: string, settingsSaved: boolean} & (
  | {status: 'cancelled' | 'busy'}
  | {status: 'error', kind: ReadError, stage: Stage}
  | {status: 'ready', session: number, json: string}
)

export interface PageSettings {
  theme: 'stalhrim' | 'dragonbone' | 'dwemer'
  tab: string
  dense: string
  eid: string
  lang: string
  marks: Record<string, string[]>
  filters: Record<string, string>
  addons_off: string[]
  fast_loading: boolean
  ui_animations: boolean
  skia_graphite: boolean
}
export type Setting = {
  [K in keyof PageSettings]: {key: K, value: PageSettings[K] | (K extends 'theme' ? never : null)}
}[keyof PageSettings]

type Count = [done: number, total: number]
type Category = 'quests' | 'locations' | 'spells' | 'shouts' | 'enchanting' | 'ingredients' | 'perks' | 'collectibles' | 'books'
type Rows<T> = Partial<Record<Category, Record<string, T>>>
export interface RowProgress {
  done: boolean
  failed: boolean
  alt: boolean
  counted: boolean
  inBlock: boolean
  block: number
  sub: number | null
  mask?: number
  have?: number
  effect?: {status: 'normal' | 'alternative' | 'failed' | 'done', count: 'keep' | 'include' | 'exclude'}
}
export interface Progress {
  session: number
  rows: Rows<RowProgress>
  totals: Record<Category, Count>
  panels: Record<string, Count>
  blocks: Count[]
  errors: string[]
}
export interface Engine extends Progress {
  comparison: {from: number, items: [Category, string, 'failed' | 'done' | 'not'][]} | null
  statistics: [string, number][][] | null
  forms: [number, Category, string][]
  storageKeys: Rows<string>
}
export interface LoadedData {
  format: 'skyrim-tracker/2'
  save: {number: number, file: string}
  player: {name: string}
  plugins: {full: string[], light: string[]}
  categories: Partial<Record<Category, unknown>>
  engine: Engine
}
export interface Bootstrap {
  __STE_SETTINGS__: Partial<PageSettings>
  __STE_SEARCH__: Rows<{english: string, editors: string, local: number[], details?: string, stages?: string[]}>
  __STE_LANGS__: {code: string, name: string, rows: Rows<{name: string, search: string}>}[]
}

export type CsvSource = {session: number, language: string, marks: string[]} | {text: string, count: number}
type ToolStatus = 'ok' | 'error' | 'busy'
type Command<A, R> = {args: A, result: R}
export interface Commands {
  load_save: Command<{operation: number, request: LoadRequest}, LoadReply>
  finish_save: Command<{operation: number, session: number, accept: boolean}, boolean>
  mark_progress: Command<{session: number, marks: string[]}, Progress | null>
  export_csv: Command<{name: string} & CsvSource, [ToolStatus | 'cancel', number]>
  set_setting: Command<Setting, boolean>
  zoom_changed: Command<{ratio: number}, boolean>
  set_zoom: Command<{zoom: number}, boolean>
  log_rule_errors: Command<{messages: string[]}, void>
  open_data_folder: Command<void, ToolStatus>
  open_nexus_page: Command<void, boolean>
  page_ready: Command<void, boolean>
  toggle_fullscreen: Command<void, boolean>
}
export type Invoke = <K extends keyof Commands>(command: K, ...args: Commands[K]['args'] extends void ? [] : [Commands[K]['args']]) => Promise<Commands[K]['result']>
