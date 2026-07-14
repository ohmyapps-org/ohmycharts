import type { DayInput } from "../core/types";

interface DailyInputProps {
  dayInputs: DayInput[];
  totalPoints: number;
  onDayChange: (day: number, value: number | null) => void;
  disabled?: boolean;
}

export function DailyInput({
  dayInputs,
  totalPoints,
  onDayChange,
  disabled = false,
}: DailyInputProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {dayInputs.map((day) => (
        <div key={day.day}>
          <label
            htmlFor={`day-${day.day}`}
            className="block text-xs font-mono font-medium text-navy-500 mb-1"
          >
            Day {day.day}
          </label>
          <input
            id={`day-${day.day}`}
            type="number"
            min={0}
            max={totalPoints}
            placeholder="--"
            value={day.remaining ?? ""}
            disabled={disabled}
            onChange={(e) =>
              onDayChange(
                day.day,
                e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
              )
            }
            className="w-full border border-navy-200 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent disabled:bg-navy-200/20 disabled:text-navy-500 transition-shadow duration-150"
          />
        </div>
      ))}
    </div>
  );
}
