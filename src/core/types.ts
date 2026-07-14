export interface SprintConfig {
  totalPoints: number;
  sprintDays: number;
  name: string;
}

export interface ChartPoint {
  day: number;
  value: number;
}

export interface BurndownData {
  ideal: ChartPoint[];
  actual: ChartPoint[];
}

export interface DayInput {
  day: number;
  remaining: number | null;
}

export interface Story {
  id: string;
  title: string;
  points: number;
}

export interface PracticeSession {
  stories: Story[];
  sprintDays: number;
  correctBurndown: ChartPoint[];
}

export interface ScoreResult {
  mae: number;
  score: number;
  label: string;
}

export type AppMode = "manual" | "stories" | "practice" | "github";

export interface Track {
  id: string;
  name: string;
  mode: AppMode;
  createdAt: string;
  updatedAt: string;
  config: SprintConfig;
  stories: Story[];
  dailyData: Record<number, number>;
  practiceSession: PracticeSession | null;
  practiceSubmitted: boolean;
  practiceResult: ScoreResult | null;
}

export interface SeriesLine {
  label: string;
  points: ChartPoint[];
  color: string;
}

// === GitHub Projects v2 Integration ===

export interface GitHubProjectSummary {
  id: string;
  title: string;
  url: string;
  createdAt: string;
  source: "personal" | `org:${string}`;
}

export interface GitHubIteration {
  id: string;
  title: string;
  startDate: string;
  duration: number;
}

export interface GitHubSizeOption {
  id: string;
  name: string;
  storyPoints: number;
}

export interface GitHubProjectConfig {
  id: string;
  title: string;
  url: string;
  createdAt: string;
  iterations: GitHubIteration[];
  sizeOptions: GitHubSizeOption[];
  sizeFieldId: string;
  statusFieldId: string | null;
}

export interface BurndownSeries {
  ideal: number[];
  actual: number[];
  expected: number[];
}

export interface SprintBurndown {
  sprintId: string;
  sprintName: string;
  startDate: string;
  endDate: string;
  totalPoints: number;
  series: BurndownSeries;
  warnings: string[];
}

export interface ProcessedSprintItem {
  id: string;
  title: string;
  points: number;
  completedAt: string | null;
  dayCompleted: number | null;
}

export interface CompletedSprintStats {
  totalPoints: number;
  completedPoints: number;
  durationDays: number;
}

export interface UnassignedItemInfo {
  title: string;
  points: number;
  isDone: boolean;
  iterationId: string | null;
}
