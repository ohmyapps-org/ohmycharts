import { useState } from "react";
import type { Track, SeriesLine } from "../core/types";
import { computeStats, extractTrackIdeal, extractTrackActual } from "../core/storage";
import { BurndownChart } from "./BurndownChart";

interface CompareViewProps {
  tracks: Track[];
  onLoadTrack: (id: string) => void;
}

const PALETTE = ["#0F2854", "#1C4D8D", "#4988C4", "#BDE8F5"];

const cellClass = "text-right py-2.5 px-3 font-mono text-sm text-navy-700";

export function CompareView({ tracks, onLoadTrack }: CompareViewProps) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(tracks.length > 0 ? [tracks[0].id] : []),
  );

  if (tracks.length === 0) {
    return (
      <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6 text-center text-navy-500">
        No tracks to compare. Create some tracks first.
      </section>
    );
  }

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedTracks = tracks.filter((t) => selected.has(t.id));

  const maxDays = Math.max(...tracks.map((t) => t.config.sprintDays));
  const maxPoints = Math.max(...tracks.map((t) => t.config.totalPoints));

  const allStats = tracks.map((t) => ({ track: t, stats: computeStats(t) }));

  const avgBurnRate =
    tracks.reduce((s, t) => s + t.config.totalPoints / t.config.sprintDays, 0) / tracks.length;
  const avgVariance = allStats.reduce((s, { stats }) => s + stats.endVariance, 0) / tracks.length;

  const series: SeriesLine[] = selectedTracks.map((t, i) => ({
    label: t.name,
    points: extractTrackActual(t),
    color: PALETTE[i % PALETTE.length],
  }));

  const firstIdeal =
    selectedTracks.length > 0 ? extractTrackIdeal(selectedTracks[0]) : [{ day: 0, value: 0 }];

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
        <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">Compare tracks</h2>

        <div className="flex gap-2 flex-wrap mb-6">
          {tracks.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggle(t.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                selected.has(t.id)
                  ? "border-navy-500 bg-navy-200/20 text-navy-900"
                  : "border-navy-200 text-navy-500 hover:border-navy-300"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
              />
              {t.name}
            </button>
          ))}
        </div>

        {selectedTracks.length >= 2 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-navy-200">
                  <th className="text-left py-2.5 pr-4 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Track
                  </th>
                  <th className="text-right py-2.5 px-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Pts
                  </th>
                  <th className="text-right py-2.5 px-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Days
                  </th>
                  <th className="text-right py-2.5 px-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Burn/d
                  </th>
                  <th className="text-right py-2.5 px-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Filled
                  </th>
                  <th className="text-right py-2.5 px-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Var
                  </th>
                  <th className="text-right py-2.5 px-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-right py-2.5 pl-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                    Score
                  </th>
                  <th className="text-right py-2.5 pl-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider"></th>
                </tr>
              </thead>
              <tbody>
                {selectedTracks.map((t, i) => {
                  const s = computeStats(t);
                  return (
                    <tr key={t.id} className="border-b border-navy-200/50">
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
                          />
                          <span className="font-medium text-navy-900 text-sm">{t.name}</span>
                        </div>
                      </td>
                      <td className={cellClass}>{s.totalPoints}</td>
                      <td className={cellClass}>{s.totalDays}</td>
                      <td className={cellClass}>{s.burnRate}</td>
                      <td className={cellClass}>
                        {s.entriesFilled}/{s.totalDays}
                      </td>
                      <td
                        className={`text-right py-2.5 px-3 font-mono text-sm ${s.endVariance > 0 ? "text-red-600" : "text-navy-700"}`}
                      >
                        {s.endVariance > 0 ? `+${s.endVariance}` : s.endVariance}
                      </td>
                      <td className="text-right py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-medium ${
                            s.onTrack ? "text-navy-700" : "text-red-600"
                          }`}
                          style={{
                            backgroundColor: s.onTrack
                              ? "color-mix(in srgb, #4988C4 10%, white)"
                              : "color-mix(in srgb, #ef4444 10%, white)",
                          }}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${s.onTrack ? "bg-navy-500" : "bg-red-500"}`}
                          />
                          {s.onTrack ? "On track" : "Behind"}
                        </span>
                      </td>
                      <td className="text-right py-2.5 pl-3 font-mono text-sm text-navy-700">
                        {s.practiceScore !== null ? `${s.practiceScore}` : "-"}
                      </td>
                      <td className="text-right py-2.5 pl-3">
                        <button
                          type="button"
                          onClick={() => onLoadTrack(t.id)}
                          className="text-navy-600 hover:text-navy-900 text-xs font-medium font-sans transition-colors"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-navy-200 font-medium text-navy-500">
                  <td className="py-2.5 pr-4 font-mono text-xs uppercase tracking-wider">
                    Average
                  </td>
                  <td className="text-right py-2.5 px-3 font-mono text-sm">
                    {Math.round(
                      allStats.reduce((s, { stats }) => s + stats.totalPoints, 0) / tracks.length,
                    )}
                  </td>
                  <td className="text-right py-2.5 px-3 font-mono text-sm">
                    {Math.round(
                      allStats.reduce((s, { stats }) => s + stats.totalDays, 0) / tracks.length,
                    )}
                  </td>
                  <td className="text-right py-2.5 px-3 font-mono text-sm">
                    {Math.round(avgBurnRate * 100) / 100}
                  </td>
                  <td className="text-right py-2.5 px-3 font-mono text-sm" colSpan={2}>
                    <span className="text-navy-400">Avg var:</span>{" "}
                    {Math.round(avgVariance * 100) / 100}
                  </td>
                  <td className="text-right py-2.5 px-3" colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {selectedTracks.length > 0 && (
        <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
          <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">Overlay chart</h2>
          <BurndownChart
            ideal={firstIdeal}
            actual={series[0]?.points ?? []}
            series={series}
            sprintDays={maxDays}
            totalPoints={maxPoints}
          />
        </section>
      )}
    </div>
  );
}
