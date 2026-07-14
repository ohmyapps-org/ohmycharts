import type { ScoreResult } from "../core/types";

interface ScoreCardProps {
  result: ScoreResult;
  onRetry: () => void;
}

const colorMap: Record<string, string> = {
  Excellent: "text-navy-900 bg-navy-200/30 border-navy-500/30",
  Great: "text-navy-700 bg-navy-200/20 border-navy-500/20",
  Good: "text-navy-500 bg-navy-200/10 border-navy-200",
  Fair: "text-amber-700 bg-amber-50 border-amber-200",
  "Keep practicing": "text-red-600 bg-red-50 border-red-200",
};

const strokeMap: Record<string, string> = {
  Excellent: "stroke-navy-700",
  Great: "stroke-navy-500",
  Good: "stroke-navy-500",
  Fair: "stroke-amber-500",
  "Keep practicing": "stroke-red-500",
};

export function ScoreCard({ result, onRetry }: ScoreCardProps) {
  const colors = colorMap[result.label] ?? colorMap["Keep practicing"];
  const stroke = strokeMap[result.label] ?? strokeMap["Keep practicing"];

  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (result.score / 100) * circumference;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-8 text-center space-y-6">
      <div className="relative w-36 h-36 mx-auto">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#BDE8F5" strokeWidth="8" />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            className={stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-3xl font-mono font-bold text-navy-900">{result.score}</span>
        </div>
      </div>

      <div
        className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-medium ${colors}`}
      >
        {result.label}
      </div>

      <div className="text-sm font-mono text-navy-500">
        Mean absolute error: <span className="font-semibold text-navy-700">{result.mae}</span>{" "}
        points
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="px-5 py-2 text-sm font-medium text-white bg-navy-700 rounded-lg hover:bg-navy-900 transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
