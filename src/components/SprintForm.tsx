import type { SprintConfig } from "../core/types";

interface SprintFormProps {
  config: SprintConfig;
  onChange: (config: SprintConfig) => void;
  onReset: () => void;
  hidePoints?: boolean;
}

const inputClass =
  "w-full border rounded-lg px-3 py-2.5 text-sm font-sans bg-white focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent transition-shadow duration-150";
const labelClass =
  "block text-xs font-mono font-medium text-navy-700 mb-1.5 uppercase tracking-wider";

export function SprintForm({ config, onChange, onReset, hidePoints = false }: SprintFormProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div>
        <label htmlFor="name" className={labelClass}>
          Sprint name
        </label>
        <input
          id="name"
          type="text"
          value={config.name}
          onChange={(e) => onChange({ ...config, name: e.target.value })}
          className={inputClass + " border-navy-200"}
          placeholder="e.g. Sprint 1"
        />
      </div>
      {!hidePoints && (
        <div>
          <label htmlFor="points" className={labelClass}>
            Story points
          </label>
          <input
            id="points"
            type="number"
            min={1}
            value={config.totalPoints}
            onChange={(e) =>
              onChange({ ...config, totalPoints: Math.max(1, Number(e.target.value)) })
            }
            className={inputClass + " border-navy-200 font-mono"}
          />
        </div>
      )}
      <div>
        <label htmlFor="days" className={labelClass}>
          Sprint days
        </label>
        <input
          id="days"
          type="number"
          min={1}
          value={config.sprintDays}
          onChange={(e) => onChange({ ...config, sprintDays: Math.max(1, Number(e.target.value)) })}
          className={inputClass + " border-navy-200 font-mono"}
        />
      </div>
      <div className={`flex justify-end ${hidePoints ? "sm:col-span-2" : "sm:col-span-3"}`}>
        <button
          type="button"
          onClick={onReset}
          className="px-4 py-2 text-sm font-medium text-navy-700 bg-navy-200/50 rounded-lg hover:bg-navy-200 transition-colors"
        >
          Reset data
        </button>
      </div>
    </div>
  );
}
