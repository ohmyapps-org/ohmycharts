import type { Track } from "../core/types";
import { computeStats } from "../core/storage";

interface TrackSidebarProps {
  tracks: Track[];
  currentId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onCompare: () => void;
}

const COLORS = ["#0F2854", "#1C4D8D", "#4988C4", "#BDE8F5"];

export function TrackSidebar({
  tracks,
  currentId,
  onSelect,
  onNew,
  onDelete,
  onCompare,
}: TrackSidebarProps) {
  return (
    <div className="bg-white/80 backdrop-blur-sm border-b border-navy-200/40">
      <div className="max-w-5xl mx-auto px-6 py-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono font-medium text-navy-500 uppercase tracking-wider mr-1">
            Tracks
          </span>
          {tracks.map((track, i) => {
            const isActive = track.id === currentId;
            const stats = computeStats(track);
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelect(track.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                  isActive
                    ? "border-navy-700 bg-navy-900 text-white"
                    : "border-navy-200 text-navy-700 hover:border-navy-500 hover:bg-white"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: COLORS[i % COLORS.length] }}
                />
                <span className="max-w-28 truncate">{track.name}</span>
                <span className="font-mono" style={{ color: isActive ? "#BDE8F5" : "#4988C4" }}>
                  {stats.totalPoints}pts
                </span>
                {isActive && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(track.id);
                    }}
                    className="ml-0.5 hover:text-red-300 transition-colors"
                    style={{ color: isActive ? "#BDE8F5" : undefined }}
                    aria-label="Delete track"
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M3 3L9 9M9 3L3 9"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onNew}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-navy-600 hover:bg-navy-200/50 border border-dashed border-navy-300 transition-colors"
          >
            + New
          </button>
          {tracks.length >= 2 && (
            <button
              type="button"
              onClick={onCompare}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-navy-600 hover:bg-navy-200/50 border border-navy-200 transition-colors ml-auto"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="8" width="4" height="5" rx="0.5" fill="#1C4D8D" opacity="0.6" />
                <rect x="5" y="5" width="4" height="8" rx="0.5" fill="#1C4D8D" opacity="0.8" />
                <rect x="9" y="2" width="4" height="11" rx="0.5" fill="#0F2854" />
              </svg>
              Compare
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
