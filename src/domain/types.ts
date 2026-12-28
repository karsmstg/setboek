import type { Region } from './targets'

export const MUSCLES = [
  'Borst', 'Rug', 'Schouders', 'Triceps', 'Biceps', 'Bovenbenen voor',
  'Bovenbenen achter', 'Billen', 'Binnenkant bovenbeen', 'Kuiten', 'Buik',
] as const
export type Muscle = (typeof MUSCLES)[number]

export const KINDS = ['gewicht', 'lichaam', 'extra', 'hulp'] as const
/** gewicht = gewoon, lichaam = zonder kilo's, extra = kilo's erbij, hulp = kilo's eraf */
export type Kind = (typeof KINDS)[number]
export type Size = 'klein' | 'groot'

export interface Exercise {
  id: string
  name: string
  muscle: Muscle
  size: Size
  kind: Kind
  /** null = het standaardbereik uit de instellingen */
  range: Range | null
  restSec: number
  step: number
  archived: boolean
  /** Spieren die meehelpen. Ontbreekt dit, dan geldt de meegeleverde lijst. */
  helps?: Region[]
}

export interface Range { min: number; max: number }

export interface ProgramItem {
  id: string
  exerciseId: string
  sets: number
  range: Range | null
}
export interface ProgramDay { id: string; name: string; items: ProgramItem[] }
export interface Program {
  id: string
  name: string
  note: string
  days: ProgramDay[]
  archived: boolean
  order: number
}

/** Herhalingen over; 3 betekent "3 of meer". null = niet ingevuld. */
export type Rir = 0 | 1 | 2 | 3 | null

export interface WorkoutSet {
  id: string
  kg: number
  reps: number
  warmup: boolean
  rir: Rir
  poorForm: boolean
  doneAt: number
}
export type Draft = Omit<WorkoutSet, 'doneAt'>

/** Kopie van de oefening op het moment van trainen. */
export interface ExerciseSnapshot {
  exerciseId: string
  name: string
  muscle: Muscle
  size: Size
  kind: Kind
  step: number
}

export interface Entry {
  id: string
  exercise: ExerciseSnapshot
  targetSets: number
  range: Range
  sets: WorkoutSet[]
  draft: Draft | null
  /** Het werkgewicht dat klaarstond toen je begon met opwarmen. */
  planKg?: number | null
  note: string
  pain: boolean
  skipped: boolean
}

export interface RestTimer { endAt: number; seconds: number; entryId: string }

export interface Workout {
  id: string
  name: string
  programId: string | null
  dayId: string | null
  /** Lokale datum bij de start, zodat middernacht of een andere tijdzone niets verschuift. */
  date: string
  startedAt: number
  finishedAt: number | null
  entries: Entry[]
  currentEntryId: string | null
  timer: RestTimer | null
}

export interface BodyWeight { id: string; date: string; kg: number }

export interface Settings {
  activeProgramId: string | null
  beginner: boolean
  sound: boolean
  theme: 'auto' | 'licht' | 'donker'
  trackBodyWeight: boolean
  lastBackupAt: number | null
  /** Versie van de meegeleverde schema's waar deze gegevens bij horen. */
  catalog: number
}

export const DEFAULT_SETTINGS: Settings = {
  activeProgramId: null,
  beginner: false,
  sound: true,
  theme: 'auto',
  trackBodyWeight: false,
  lastBackupAt: null,
  catalog: 4,
}

export interface AppData {
  exercises: Exercise[]
  programs: Program[]
  workouts: Workout[]
  bodyweights: BodyWeight[]
  settings: Settings
}
