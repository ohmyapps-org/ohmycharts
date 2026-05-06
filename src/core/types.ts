export interface SprintConfig {
  totalPoints: number
  sprintDays: number
  name: string
}

export interface ChartPoint {
  day: number
  value: number
}

export interface BurndownData {
  ideal: ChartPoint[]
  actual: ChartPoint[]
}

export interface DayInput {
  day: number
  remaining: number | null
}

export interface Story {
  id: string
  title: string
  points: number
}

export interface PracticeSession {
  stories: Story[]
  sprintDays: number
  correctBurndown: ChartPoint[]
}

export interface ScoreResult {
  mae: number
  score: number
  label: string
}

export type AppMode = 'manual' | 'stories' | 'practice'

export interface Track {
  id: string
  name: string
  mode: AppMode
  createdAt: string
  updatedAt: string
  config: SprintConfig
  stories: Story[]
  dailyData: Record<number, number>
  practiceSession: PracticeSession | null
  practiceSubmitted: boolean
  practiceResult: ScoreResult | null
}

export interface SeriesLine {
  label: string
  points: ChartPoint[]
  color: string
}
