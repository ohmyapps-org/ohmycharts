import { useState, useCallback, useEffect } from "react";
import type { SprintConfig, DayInput, Story, AppMode, Track } from "./core/types";
import { useBurndown } from "./hooks/useBurndown";
import { SprintForm } from "./components/SprintForm";
import { BurndownChart } from "./components/BurndownChart";
import { StoryInput } from "./components/StoryInput";
import { DailyInput } from "./components/DailyInput";
import { PracticePanel } from "./components/PracticePanel";
import { TrackSidebar } from "./components/TrackSidebar";
import { CompareView } from "./components/CompareView";
import { GitHubPanel } from "./components/GitHubPanel";
import {
  loadTracks,
  saveTracks,
  buildDayInputs,
  trackDailyDataToInputs,
  mapToRecord,
  recordToMap,
} from "./core/storage";
import type { PracticeState } from "./components/PracticePanel";

const DEFAULT_CONFIG: SprintConfig = {
  name: "Sprint 1",
  totalPoints: 40,
  sprintDays: 10,
};

const TABS: { mode: AppMode; label: string }[] = [
  { mode: "manual", label: "Manual" },
  { mode: "stories", label: "Stories" },
  { mode: "practice", label: "Practice" },
  { mode: "github", label: "GitHub" },
];

let trackCounter = loadTracks().length + 1;

export default function App() {
  const [tracks, setTracks] = useState<Track[]>(() => loadTracks());
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [mode, setMode] = useState<AppMode>("manual");
  const [showCompare, setShowCompare] = useState(false);

  const [config, setConfig] = useState<SprintConfig>(DEFAULT_CONFIG);
  const [dayInputs, setDayInputs] = useState<DayInput[]>(() =>
    buildDayInputs(DEFAULT_CONFIG.sprintDays),
  );
  const [actualMap, setActualMap] = useState<Map<number, number>>(new Map());
  const [stories, setStories] = useState<Story[]>([]);

  const [practiceState, setPracticeState] = useState<PracticeState | null>(null);

  useEffect(() => {
    saveTracks(tracks);
  }, [tracks]);

  const { ideal, actual, onTrack, variance } = useBurndown(
    { totalPoints: config.totalPoints, sprintDays: config.sprintDays, name: config.name },
    actualMap,
  );

  const persistTrack = useCallback(() => {
    if (!currentId) return;
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== currentId) return t;
        let updated: Track = {
          ...t,
          name: config.name,
          mode,
          updatedAt: new Date().toISOString(),
          config: { ...config },
          stories: [...stories],
          dailyData: mapToRecord(actualMap),
        };
        if (mode === "practice" && practiceState) {
          updated = {
            ...updated,
            practiceSession: practiceState.session ? { ...practiceState.session } : null,
            practiceSubmitted: practiceState.submitted,
            practiceResult: practiceState.result ? { ...practiceState.result } : null,
          };
        }
        return updated;
      }),
    );
  }, [currentId, config, stories, actualMap, mode, practiceState]);

  const loadTrackIntoState = useCallback((track: Track) => {
    setConfig({ ...track.config });
    setStories([...track.stories]);
    setDayInputs(trackDailyDataToInputs(track.dailyData, track.config.sprintDays));
    setActualMap(recordToMap(track.dailyData));
    setMode(track.mode);
    if (track.mode === "practice") {
      setPracticeState({
        sprintDays: track.config.sprintDays,
        session: track.practiceSession ? { ...track.practiceSession } : null,
        dayInputs: trackDailyDataToInputs(track.dailyData, track.config.sprintDays),
        dailyRecord: { ...track.dailyData },
        submitted: track.practiceSubmitted,
        result: track.practiceResult ? { ...track.practiceResult } : null,
      });
    } else {
      setPracticeState(null);
    }
  }, []);

  const createNewTrack = useCallback(
    (m: AppMode) => {
      const name = `Track ${trackCounter++}`;
      const now = new Date().toISOString();
      const track: Track = {
        id: crypto.randomUUID(),
        name,
        mode: m,
        createdAt: now,
        updatedAt: now,
        config:
          m === "practice" ? { name, totalPoints: 0, sprintDays: 10 } : { ...DEFAULT_CONFIG, name },
        stories: [],
        dailyData: {},
        practiceSession: null,
        practiceSubmitted: false,
        practiceResult: null,
      };
      setTracks((prev) => [...prev, track]);
      loadTrackIntoState(track);
      setCurrentId(track.id);
      setMode(m);
      setShowCompare(false);
    },
    [loadTrackIntoState],
  );

  const selectTrack = useCallback(
    (id: string) => {
      const track = tracks.find((t) => t.id === id);
      if (!track) return;
      setCurrentId(id);
      loadTrackIntoState(track);
      setShowCompare(false);
    },
    [tracks, loadTrackIntoState],
  );

  const deleteTrack = useCallback(
    (id: string) => {
      setTracks((prev) => {
        const next = prev.filter((t) => t.id !== id);
        if (id === currentId) {
          if (next.length > 0) {
            const toLoad = next[next.length - 1];
            setTimeout(() => selectTrack(toLoad.id), 0);
          } else {
            setCurrentId(null);
            setConfig(DEFAULT_CONFIG);
            setStories([]);
            setDayInputs(buildDayInputs(DEFAULT_CONFIG.sprintDays));
            setActualMap(new Map());
            setPracticeState(null);
          }
        }
        return next;
      });
    },
    [currentId, selectTrack],
  );

  const handleConfigChange = useCallback((newConfig: SprintConfig) => {
    setConfig(newConfig);
    setDayInputs(buildDayInputs(newConfig.sprintDays));
    setActualMap(new Map());
  }, []);

  const handleDayChange = useCallback((day: number, value: number | null) => {
    setDayInputs((prev) => prev.map((d) => (d.day === day ? { ...d, remaining: value } : d)));
    setActualMap((prev) => {
      const next = new Map(prev);
      if (value === null) next.delete(day);
      else next.set(day, value);
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setDayInputs(buildDayInputs(config.sprintDays));
    setActualMap(new Map());
  }, [config.sprintDays]);

  const handleStoriesChange = useCallback(
    (newStories: Story[]) => {
      setStories(newStories);
      const total = newStories.reduce((s, st) => s + st.points, 0);
      setConfig((prev) => ({ ...prev, totalPoints: Math.max(1, total) }));
      setDayInputs(buildDayInputs(config.sprintDays));
      setActualMap(new Map());
    },
    [config.sprintDays],
  );

  const handlePracticeStateChange = useCallback((data: PracticeState) => {
    setPracticeState(data);
    setDayInputs(data.dayInputs);
    setActualMap(new Map(Object.entries(data.dailyRecord).map(([k, v]) => [Number(k), v])));
  }, []);

  const switchMode = useCallback(
    (newMode: AppMode) => {
      setShowCompare(false);
      if (!currentId) {
        createNewTrack(newMode);
        return;
      }
      setMode(newMode);
      if (newMode !== "practice") setPracticeState(null);
    },
    [currentId, createNewTrack],
  );

  const storiesTotal = stories.reduce((s, st) => s + st.points, 0);
  const showForm = mode === "manual" || mode === "stories";

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "color-mix(in srgb, #BDE8F5 15%, white)" }}
    >
      <header className="bg-navy-900 border-b border-navy-700">
        <div className="max-w-5xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-semibold text-white tracking-tight">
                OhMyCharts
              </h1>
              <p className="text-sm mt-0.5" style={{ color: "#BDE8F5" }}>
                Scrum burndown calculator
              </p>
            </div>
            {currentId && (
              <button
                type="button"
                onClick={persistTrack}
                className="px-5 py-2 text-sm font-medium text-navy-900 bg-white rounded-lg hover:bg-navy-200 transition-colors"
              >
                Save
              </button>
            )}
          </div>
          <nav className="flex gap-1 mt-4">
            {TABS.map(({ mode: m, label }) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  switchMode(m);
                  setShowCompare(false);
                }}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  mode === m && !showCompare
                    ? "bg-white text-navy-900"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCompare(true)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                showCompare
                  ? "bg-white text-navy-900"
                  : "text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              Compare
            </button>
          </nav>
        </div>
      </header>

      <TrackSidebar
        tracks={tracks}
        currentId={currentId}
        onSelect={selectTrack}
        onNew={() => createNewTrack("manual")}
        onDelete={deleteTrack}
        onCompare={() => setShowCompare(true)}
      />

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {showCompare ? (
          <CompareView tracks={tracks} onLoadTrack={selectTrack} />
        ) : mode === "github" ? (
          <GitHubPanel />
        ) : showForm ? (
          <>
            <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
              <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">
                Sprint configuration
              </h2>
              <SprintForm
                config={config}
                onChange={handleConfigChange}
                onReset={handleReset}
                hidePoints={mode === "stories"}
              />
            </section>

            {mode === "stories" && (
              <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
                <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">Backlog</h2>
                <StoryInput stories={stories} onChange={handleStoriesChange} />
              </section>
            )}

            {mode === "manual" && (
              <>
                <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-serif font-semibold text-navy-900">
                      Burndown chart
                    </h2>
                    {actual.length > 1 && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium ${
                          onTrack ? "text-navy-700" : "text-red-600"
                        }`}
                        style={{
                          backgroundColor: onTrack
                            ? "color-mix(in srgb, #4988C4 10%, white)"
                            : "color-mix(in srgb, #ef4444 10%, white)",
                        }}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${onTrack ? "bg-navy-500" : "bg-red-500"}`}
                        />
                        {onTrack ? "On track" : `${Math.abs(variance)} pts behind`}
                      </span>
                    )}
                  </div>
                  <BurndownChart
                    ideal={ideal}
                    actual={actual}
                    sprintDays={config.sprintDays}
                    totalPoints={config.totalPoints}
                  />
                </section>

                <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
                  <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">
                    Daily remaining points
                  </h2>
                  <DailyInput
                    dayInputs={dayInputs}
                    totalPoints={config.totalPoints}
                    onDayChange={handleDayChange}
                  />
                </section>
              </>
            )}

            {mode === "stories" && stories.length > 0 && (
              <>
                <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-serif font-semibold text-navy-900">
                      Burndown chart
                    </h2>
                    {actual.length > 1 && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium ${
                          onTrack ? "text-navy-700" : "text-red-600"
                        }`}
                        style={{
                          backgroundColor: onTrack
                            ? "color-mix(in srgb, #4988C4 10%, white)"
                            : "color-mix(in srgb, #ef4444 10%, white)",
                        }}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${onTrack ? "bg-navy-500" : "bg-red-500"}`}
                        />
                        {onTrack ? "On track" : `${Math.abs(variance)} pts behind`}
                      </span>
                    )}
                  </div>
                  <BurndownChart
                    ideal={ideal}
                    actual={actual}
                    sprintDays={config.sprintDays}
                    totalPoints={config.totalPoints}
                  />
                </section>

                <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
                  <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">
                    Daily remaining points
                  </h2>
                  <DailyInput
                    dayInputs={dayInputs}
                    totalPoints={storiesTotal}
                    onDayChange={handleDayChange}
                  />
                </section>
              </>
            )}
          </>
        ) : (
          <PracticePanel
            key={currentId ?? "practice-new"}
            initialData={practiceState}
            onStateChange={handlePracticeStateChange}
          />
        )}

        {!currentId && !showCompare && (
          <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6 text-center py-12">
            <p className="text-navy-500 mb-4">No track selected. Create one to get started.</p>
            <button
              type="button"
              onClick={() => createNewTrack("manual")}
              className="px-5 py-2 text-sm font-medium text-white bg-navy-700 rounded-lg hover:bg-navy-900 transition-colors"
            >
              New track
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
