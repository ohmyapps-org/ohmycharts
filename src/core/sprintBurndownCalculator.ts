import type { CompletedSprintStats } from "./types";

export function calculateIdealSeries(totalPoints: number, durationDays: number): number[] {
  return Array.from(
    { length: durationDays + 1 },
    (_, day) => Math.round(totalPoints * (1 - day / durationDays) * 100) / 100,
  );
}

export function calculateActualSeries(
  totalPoints: number,
  completedByDay: number[],
  durationDays: number,
): number[] {
  const series: number[] = [];
  let remaining = totalPoints;

  for (let day = 0; day <= durationDays; day++) {
    if (day > 0) {
      remaining -= completedByDay[day] ?? 0;
    }
    series.push(Math.max(0, Math.round(remaining * 100) / 100));
  }

  return series;
}

export function computeWeightedVelocity(
  completedSprints: CompletedSprintStats[],
  lambda = 0.5,
): { velocity: number } {
  const totalWeight = completedSprints.reduce(
    (sum, _, i) => sum + Math.pow(lambda, completedSprints.length - 1 - i),
    0,
  );

  if (totalWeight === 0) return { velocity: 0 };

  const weightedSum = completedSprints.reduce((sum, sprint, i) => {
    const weight = Math.pow(lambda, completedSprints.length - 1 - i);
    const velocity = sprint.durationDays > 0 ? sprint.completedPoints / sprint.durationDays : 0;
    return sum + velocity * weight;
  }, 0);

  return { velocity: weightedSum / totalWeight };
}

export function calculateExpectedSeries(
  totalPoints: number,
  completedByDay: number[],
  today: number,
  weightedVelocity: number,
  durationDays: number,
): number[] {
  let cumulativeCompleted = 0;
  for (let d = 0; d <= today; d++) {
    cumulativeCompleted += completedByDay[d] ?? 0;
  }
  const remainingToday = totalPoints - cumulativeCompleted;

  const series: number[] = [];
  for (let day = 0; day <= durationDays; day++) {
    if (day <= today) {
      let r = totalPoints;
      for (let d = 1; d <= day; d++) {
        r -= completedByDay[d] ?? 0;
      }
      series.push(Math.max(0, Math.round(r * 100) / 100));
    } else {
      const projected = remainingToday - weightedVelocity * (day - today);
      series.push(Math.max(0, Math.round(projected * 100) / 100));
    }
  }

  return series;
}

export function getSprintStatus(startDate: string, endDate: string): "past" | "current" | "future" {
  const now = Date.now();
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();

  if (now > end) return "past";
  if (now >= start) return "current";
  return "future";
}

export function getCurrentDayInSprint(startDate: string): number {
  const start = new Date(startDate).getTime();
  const now = Date.now();
  const msSinceStart = now - start;
  return Math.max(0, Math.floor(msSinceStart / (24 * 60 * 60 * 1000)));
}
