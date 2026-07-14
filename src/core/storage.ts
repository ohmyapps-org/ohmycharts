import type { Track, DayInput, ChartPoint, Story, SprintConfig } from "./types";

const STORAGE_KEY = "ohmy-charts-tracks";

export function loadTracks(): Track[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveTracks(tracks: Track[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
  } catch {
    console.warn("Failed to save tracks to localStorage");
  }
}

export function createTrack(
  name: string,
  mode: Track["mode"],
  config: SprintConfig,
  stories: Story[],
): Track {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    mode,
    createdAt: now,
    updatedAt: now,
    config: { ...config },
    stories: [...stories],
    dailyData: {},
    practiceSession: null,
    practiceSubmitted: false,
    practiceResult: null,
  };
}

export function updateTrack(track: Track): Track {
  return { ...track, updatedAt: new Date().toISOString() };
}

export function mapToRecord(map: Map<number, number>): Record<number, number> {
  const record: Record<number, number> = {};
  for (const [key, val] of map) {
    record[key] = val;
  }
  return record;
}

export function recordToMap(record: Record<number, number>): Map<number, number> {
  return new Map(Object.entries(record).map(([k, v]) => [Number(k), v]));
}

export function buildDayInputs(days: number): DayInput[] {
  return Array.from({ length: days }, (_, i) => ({ day: i + 1, remaining: null }));
}

export function trackDailyDataToInputs(
  dailyData: Record<number, number>,
  sprintDays: number,
): DayInput[] {
  return Array.from({ length: sprintDays }, (_, i) => {
    const day = i + 1;
    return { day, remaining: dailyData[day] ?? null };
  });
}

export function extractTrackIdeal(track: Track): ChartPoint[] {
  const points: ChartPoint[] = [];
  const perDay = track.config.totalPoints / track.config.sprintDays;
  for (let d = 0; d <= track.config.sprintDays; d++) {
    points.push({
      day: d,
      value: Math.round((track.config.totalPoints - perDay * d) * 100) / 100,
    });
  }
  return points;
}

export function extractTrackActual(track: Track): ChartPoint[] {
  const points: ChartPoint[] = [{ day: 0, value: track.config.totalPoints }];
  let remaining = track.config.totalPoints;
  for (let d = 1; d <= track.config.sprintDays; d++) {
    const val = track.dailyData[d];
    if (val !== undefined) remaining = val;
    points.push({ day: d, value: Math.max(0, remaining) });
  }
  return points;
}

export function computeStats(track: Track) {
  const actual = extractTrackActual(track);
  const ideal = extractTrackIdeal(track);
  const lastActual = actual[actual.length - 1];
  const lastIdeal = ideal[ideal.length - 1];
  const endVariance = lastActual.value - lastIdeal.value;
  const entriesFilled = Object.keys(track.dailyData).length;
  const onTrack = endVariance <= 0;

  return {
    entriesFilled,
    totalDays: track.config.sprintDays,
    totalPoints: track.config.totalPoints,
    burnRate: Math.round((track.config.totalPoints / track.config.sprintDays) * 100) / 100,
    endVariance: Math.round(endVariance * 100) / 100,
    onTrack,
    practiceScore: track.practiceResult?.score ?? null,
  };
}
