import { useMemo } from "react";
import type { SprintConfig } from "../core/types";
import { calculateBurndown, isOnTrack, variance } from "../core/calculator";

interface BurndownState {
  ideal: ReturnType<typeof calculateBurndown>["ideal"];
  actual: ReturnType<typeof calculateBurndown>["actual"];
  onTrack: boolean;
  variance: number;
}

export function useBurndown(
  { totalPoints, sprintDays }: SprintConfig,
  actualInputs: Map<number, number>,
): BurndownState {
  return useMemo(() => {
    const config: SprintConfig = { totalPoints, sprintDays, name: "" };
    const { ideal, actual } = calculateBurndown(config, actualInputs);
    return {
      ideal,
      actual,
      onTrack: isOnTrack(ideal, actual),
      variance: variance(ideal, actual),
    };
  }, [totalPoints, sprintDays, actualInputs]);
}
