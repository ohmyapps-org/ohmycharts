import { useState, useCallback, useEffect } from "react";
import type { PracticeSession, ChartPoint, DayInput, ScoreResult } from "../core/types";
import { generatePracticeSession, calculateBurndown, scorePractice } from "../core/calculator";
import { StoryInput } from "./StoryInput";
import { DailyInput } from "./DailyInput";
import { BurndownChart } from "./BurndownChart";
import { ScoreCard } from "./ScoreCard";

function buildDayInputs(days: number): DayInput[] {
  return Array.from({ length: days }, (_, i) => ({ day: i + 1, remaining: null }));
}

export interface PracticeState {
  sprintDays: number;
  session: PracticeSession | null;
  dayInputs: DayInput[];
  dailyRecord: Record<number, number>;
  submitted: boolean;
  result: ScoreResult | null;
}

interface PracticePanelProps {
  initialData?: PracticeState | null;
  onStateChange?: (data: PracticeState) => void;
}

const btnClass =
  "px-5 py-2 text-sm font-medium text-white bg-navy-700 rounded-lg hover:bg-navy-900 transition-colors whitespace-nowrap disabled:bg-navy-200 disabled:cursor-not-allowed";

export function PracticePanel({ initialData, onStateChange }: PracticePanelProps) {
  const [sprintDays, setSprintDays] = useState(initialData?.sprintDays ?? 10);
  const [session, setSession] = useState<PracticeSession | null>(initialData?.session ?? null);
  const [dayInputs, setDayInputs] = useState<DayInput[]>(
    initialData?.dayInputs ?? buildDayInputs(initialData?.sprintDays ?? 10),
  );
  const [actualMap, setActualMap] = useState<Map<number, number>>(
    () => new Map(Object.entries(initialData?.dailyRecord ?? {}).map(([k, v]) => [Number(k), v])),
  );
  const [submitted, setSubmitted] = useState(initialData?.submitted ?? false);
  const [result, setResult] = useState<ScoreResult | null>(initialData?.result ?? null);

  const emit = useCallback(() => {
    if (!onStateChange) return;
    onStateChange({
      sprintDays,
      session,
      dayInputs,
      dailyRecord: Object.fromEntries(actualMap),
      submitted,
      result,
    });
  }, [onStateChange, sprintDays, session, dayInputs, actualMap, submitted, result]);

  useEffect(() => {
    emit();
  }, [emit]);

  const generate = useCallback(() => {
    const s = generatePracticeSession(sprintDays);
    setSession(s);
    const inputs = buildDayInputs(sprintDays);
    setDayInputs(inputs);
    setActualMap(new Map());
    setSubmitted(false);
    setResult(null);
  }, [sprintDays]);

  const handleDayChange = useCallback((day: number, value: number | null) => {
    setDayInputs((prev) => prev.map((d) => (d.day === day ? { ...d, remaining: value } : d)));
    setActualMap((prev) => {
      const next = new Map(prev);
      if (value === null) next.delete(day);
      else next.set(day, value);
      return next;
    });
    setSubmitted(false);
    setResult(null);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!session) return;
    const r = scorePractice(
      actualMap,
      session.correctBurndown,
      session.stories.reduce((s, st) => s + st.points, 0),
    );
    setResult(r);
    setSubmitted(true);
  }, [session, actualMap]);

  const allFilled = dayInputs.every((d) => d.remaining !== null);

  const totalPoints = session ? session.stories.reduce((s, st) => s + st.points, 0) : 0;

  const actualChartPoints: ChartPoint[] =
    submitted && session
      ? [
          { day: 0, value: totalPoints },
          ...dayInputs.map((d) => ({ day: d.day, value: d.remaining ?? 0 })),
        ]
      : calculateBurndown({ totalPoints, sprintDays, name: "" }, actualMap).actual;

  const inputClass =
    "w-full border border-navy-200 rounded-lg px-3 py-2.5 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent disabled:bg-navy-200/20 transition-shadow duration-150";

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
        <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">Practice setup</h2>
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label
              htmlFor="practice-days"
              className="block text-xs font-mono font-medium text-navy-700 mb-1.5 uppercase tracking-wider"
            >
              Sprint days
            </label>
            <input
              id="practice-days"
              type="number"
              min={5}
              max={20}
              value={sprintDays}
              onChange={(e) => setSprintDays(Math.max(5, Math.min(20, Number(e.target.value))))}
              disabled={session !== null}
              className={inputClass}
            />
          </div>
          <button
            type="button"
            onClick={
              session
                ? () => {
                    setSession(null);
                    setResult(null);
                    setSubmitted(false);
                    setDayInputs(buildDayInputs(sprintDays));
                    setActualMap(new Map());
                  }
                : generate
            }
            className={btnClass}
          >
            {session ? "Reset & regenerate" : "Generate practice sprint"}
          </button>
        </div>
      </section>

      {session && (
        <>
          <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
            <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">
              Sprint stories
              <span className="ml-2 text-sm font-mono font-normal text-navy-500">
                ({session.stories.length} stories, {totalPoints} total pts)
              </span>
            </h2>
            <StoryInput stories={session.stories} onChange={() => {}} readonly />
          </section>

          <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-serif font-semibold text-navy-900">
                Your burndown estimate
              </h2>
              {!submitted && (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!allFilled}
                  className={btnClass}
                >
                  Submit & evaluate
                </button>
              )}
            </div>
            <DailyInput
              dayInputs={dayInputs}
              totalPoints={totalPoints}
              onDayChange={handleDayChange}
              disabled={submitted}
            />
          </section>

          <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
            <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">Burndown chart</h2>
            <BurndownChart
              ideal={calculateBurndown({ totalPoints, sprintDays, name: "" }, new Map()).ideal}
              actual={actualChartPoints}
              reference={submitted ? session.correctBurndown : undefined}
              sprintDays={sprintDays}
              totalPoints={totalPoints}
            />
          </section>

          {result && (
            <ScoreCard
              result={result}
              onRetry={() => {
                setSession(null);
                setResult(null);
                setSubmitted(false);
                setDayInputs(buildDayInputs(sprintDays));
                setActualMap(new Map());
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
