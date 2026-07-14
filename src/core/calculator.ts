import type {
  SprintConfig,
  ChartPoint,
  BurndownData,
  Story,
  PracticeSession,
  ScoreResult,
} from "./types";

function calculateIdealLine({ totalPoints, sprintDays }: SprintConfig): ChartPoint[] {
  const perDay = totalPoints / sprintDays;

  return Array.from({ length: sprintDays + 1 }, (_, day) => ({
    day,
    value: Math.round((totalPoints - perDay * day) * 100) / 100,
  }));
}

function fillActualGaps(
  sprintDays: number,
  totalPoints: number,
  dayInputs: Map<number, number>,
): ChartPoint[] {
  const points: ChartPoint[] = [];

  for (let day = 0; day <= sprintDays; day++) {
    if (day === 0) {
      points.push({ day: 0, value: totalPoints });
    } else if (dayInputs.has(day)) {
      points.push({ day, value: dayInputs.get(day)! });
    } else if (points.length > 0) {
      points.push({ day, value: points[points.length - 1].value });
    }
  }

  return points;
}

export function calculateBurndown(
  config: SprintConfig,
  actualInputs: Map<number, number>,
): BurndownData {
  return {
    ideal: calculateIdealLine(config),
    actual: fillActualGaps(config.sprintDays, config.totalPoints, actualInputs),
  };
}

export function isOnTrack(ideal: ChartPoint[], actual: ChartPoint[]): boolean {
  if (actual.length === 0) return true;
  const latest = actual[actual.length - 1];
  const idealAtDay = ideal.find((p) => p.day === latest.day);
  if (!idealAtDay) return true;
  return latest.value <= idealAtDay.value;
}

export function variance(ideal: ChartPoint[], actual: ChartPoint[]): number {
  if (actual.length === 0) return 0;
  const latest = actual[actual.length - 1];
  const idealAtDay = ideal.find((p) => p.day === latest.day);
  if (!idealAtDay) return 0;
  return Math.round((latest.value - idealAtDay.value) * 100) / 100;
}

export const POINT_OPTIONS = [1, 2, 3, 5, 8, 13] as const;

const STORY_TITLES = [
  "User authentication",
  "Search functionality",
  "Payment integration",
  "Dashboard view",
  "Email notifications",
  "API rate limiting",
  "Data export",
  "User profile page",
  "Admin panel",
  "Mobile responsive layout",
  "File upload system",
  "Cache layer",
  "Audit logging",
  "Password reset flow",
  "Webhook integration",
  "Analytics dashboard",
  "Dark mode",
  "Multi-language support",
  "OAuth integration",
  "Performance optimization",
  "Notification system",
  "Reporting module",
  "Search filters",
  "Drag and drop UI",
  "Real-time updates",
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generatePracticeSession(sprintDays: number): PracticeSession {
  const count = Math.floor(Math.random() * 4) + 5;
  const shuffledTitles = shuffle([...STORY_TITLES]);
  const stories: Story[] = Array.from({ length: count }, (_, i) => ({
    id: crypto.randomUUID(),
    title: shuffledTitles[i],
    points: pickRandom(POINT_OPTIONS),
  }));

  const sorted = [...stories].sort((a, b) => a.points - b.points);
  const total = sorted.reduce((s, st) => s + st.points, 0);
  const completionDays = new Map<string, number>();
  let cumulative = 0;

  for (const story of sorted) {
    cumulative += story.points;
    const day = Math.ceil((cumulative / total) * sprintDays);
    completionDays.set(story.id, Math.min(day, sprintDays));
  }

  const correctBurndown = calculateCorrectBurndown(stories, completionDays, sprintDays, total);

  return { stories, sprintDays, correctBurndown };
}

export function calculateCorrectBurndown(
  stories: Story[],
  completionDays: Map<string, number>,
  sprintDays: number,
  totalPoints: number,
): ChartPoint[] {
  const byDay = new Map<number, number>();

  for (const story of stories) {
    const day = completionDays.get(story.id) ?? sprintDays;
    byDay.set(day, (byDay.get(day) ?? 0) + story.points);
  }

  const points: ChartPoint[] = [{ day: 0, value: totalPoints }];
  let remaining = totalPoints;

  for (let day = 1; day <= sprintDays; day++) {
    remaining -= byDay.get(day) ?? 0;
    points.push({ day, value: Math.max(0, Math.round(remaining * 100) / 100) });
  }

  return points;
}

export function scorePractice(
  userInputs: Map<number, number>,
  correctBurndown: ChartPoint[],
  totalPoints: number,
): ScoreResult {
  let totalError = 0;
  let count = 0;

  for (const point of correctBurndown) {
    if (point.day === 0) continue;
    const userValue = userInputs.get(point.day);
    if (userValue === undefined) continue;
    totalError += Math.abs(userValue - point.value);
    count++;
  }

  const mae = count > 0 ? Math.round((totalError / count) * 100) / 100 : 0;
  const rawScore = Math.max(0, 100 - (mae / totalPoints) * 100);
  const score = Math.round(rawScore);

  let label: string;
  if (score >= 90) label = "Excellent";
  else if (score >= 75) label = "Great";
  else if (score >= 60) label = "Good";
  else if (score >= 40) label = "Fair";
  else label = "Keep practicing";

  return { mae, score, label };
}
