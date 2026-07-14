import { useEffect, useState } from "react";
import type {
  GitHubProjectSummary,
  SprintBurndown,
  UnassignedItemInfo,
  ChartPoint,
  SeriesLine,
} from "../core/types";
import { useGitHubProjects } from "../hooks/useGitHubProjects";
import { BurndownChart } from "./BurndownChart";

function seriesToChartPoints(series: number[]): ChartPoint[] {
  return series.map((value, day) => ({ day, value }));
}

function ProjectList({
  projects,
  selectedId,
  onSelect,
  loading,
  error,
  onRefresh,
}: {
  projects: GitHubProjectSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-serif font-semibold text-navy-900">GitHub Projects</h2>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="px-3 py-1.5 text-xs font-medium text-navy-700 bg-navy-100 rounded-lg hover:bg-navy-200 disabled:opacity-50 transition-colors"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-4 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

      {projects.length === 0 && !loading ? (
        <p className="text-navy-500 text-sm">
          No projects found. Make sure your token has access to projects.
        </p>
      ) : (
        <div className="space-y-1 max-h-80 overflow-y-auto">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedId === p.id ? "bg-navy-900 text-white" : "text-navy-700 hover:bg-navy-100"
              }`}
            >
              <span className="font-medium">{p.title}</span>
              <span className="ml-2 text-xs opacity-60">{p.source}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SprintCard({ burndown }: { burndown: SprintBurndown }) {
  const sprintDays = burndown.series.ideal.length - 1;
  const totalPoints = burndown.totalPoints;

  const actualPoints = seriesToChartPoints(burndown.series.actual);
  const expectedPoints = seriesToChartPoints(burndown.series.expected);
  const idealPoints = seriesToChartPoints(burndown.series.ideal);

  const chartSeries: SeriesLine[] = [
    { label: "Actual", points: actualPoints, color: "#0F2854" },
    { label: "Expected", points: expectedPoints, color: "#D97706" },
  ];

  return (
    <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h3 className="text-base font-serif font-semibold text-navy-900">
            {burndown.sprintName}
          </h3>
          <p className="text-xs text-navy-500 font-mono mt-0.5">
            {burndown.startDate} → {burndown.endDate} &middot; {burndown.totalPoints} pts
          </p>
        </div>
      </div>

      {burndown.warnings.length > 0 && (
        <div className="mb-4 space-y-1">
          {burndown.warnings.map((w, i) => (
            <p key={i} className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg">
              {w}
            </p>
          ))}
        </div>
      )}

      <BurndownChart
        ideal={idealPoints}
        actual={actualPoints}
        series={chartSeries}
        sprintDays={sprintDays}
        totalPoints={totalPoints}
      />
    </section>
  );
}

function UnassignedCard({ items }: { items: UnassignedItemInfo[] }) {
  if (items.length === 0) return null;
  return (
    <section className="bg-white rounded-xl shadow-sm border border-amber-200/60 p-6">
      <h3 className="text-base font-serif font-semibold text-navy-900 mb-2">
        Unassigned items ({items.length})
      </h3>
      <p className="text-xs text-navy-500 mb-3">
        These items could not be matched to any iteration (old iteration refs or no date overlap).
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-navy-200">
              <th className="text-left py-1.5 pr-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                Item
              </th>
              <th className="text-right py-1.5 px-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                Pts
              </th>
              <th className="text-right py-1.5 pl-3 font-mono text-xs font-medium text-navy-500 uppercase tracking-wider">
                Done
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i} className="border-b border-navy-200/50">
                <td className="py-1.5 pr-3 text-navy-700">{item.title}</td>
                <td className="text-right py-1.5 px-3 font-mono text-navy-700">{item.points}</td>
                <td className="text-right py-1.5 pl-3">
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${item.isDone ? "bg-green-500" : "bg-navy-300"}`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function GitHubPanel() {
  const {
    token,
    setToken,
    clearToken,
    projects,
    loadingProjects,
    projectsError,
    fetchProjects,
    selectedProjectId,
    selectProject,
    projectConfig,
    sprintBurndowns,
    unassignedItems,
    loadingProject,
    projectError,
    fetchProject,
  } = useGitHubProjects();

  const [selectedIterationId, setSelectedIterationId] = useState<string | null>(null);

  useEffect(() => {
    if (selectedProjectId) {
      fetchProject();
    }
  }, [selectedProjectId, fetchProject]);

  const selectedBurndown =
    sprintBurndowns.find((sb) => sb.sprintId === selectedIterationId) ?? sprintBurndowns[0] ?? null;

  console.log(
    "[GitHubPanel] sb.length:",
    sprintBurndowns.length,
    "selected:",
    selectedBurndown?.sprintName ?? "null",
    "iterId:",
    selectedIterationId,
  );

  if (!token) {
    return (
      <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
        <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">Connect GitHub</h2>
        <p className="text-sm text-navy-500 mb-4">
          Enter a GitHub personal access token with{" "}
          <code className="text-navy-700 bg-navy-50 px-1 rounded">read:project</code> scope.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const input = form.elements.namedItem("token") as HTMLInputElement;
            if (input.value.trim()) {
              setToken(input.value.trim());
            }
          }}
          className="flex gap-2"
        >
          <input
            name="token"
            type="password"
            placeholder="ghp_..."
            className="flex-1 px-3 py-2 text-sm border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-400 font-mono"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-navy-700 rounded-lg hover:bg-navy-900 transition-colors"
          >
            Connect
          </button>
        </form>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Token bar */}
      <div className="flex items-center justify-between bg-white rounded-xl shadow-sm border border-navy-200/40 px-6 py-3">
        <span className="text-xs text-navy-500 font-mono">Connected to GitHub</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              fetchProjects();
            }}
            disabled={loadingProjects}
            className="px-3 py-1.5 text-xs font-medium text-navy-700 bg-navy-100 rounded-lg hover:bg-navy-200 disabled:opacity-50 transition-colors"
          >
            {loadingProjects ? "Loading..." : "List projects"}
          </button>
          <button
            type="button"
            onClick={clearToken}
            className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
          >
            Disconnect
          </button>
        </div>
      </div>

      {/* Project list and detail side by side on wide screens */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Project list */}
        <div className="xl:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
            <ProjectList
              projects={projects}
              selectedId={selectedProjectId}
              onSelect={selectProject}
              loading={loadingProjects}
              error={projectsError}
              onRefresh={fetchProjects}
            />
          </div>
        </div>

        {/* Project detail */}
        <div className="xl:col-span-2 space-y-6">
          {!selectedProjectId && (
            <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6 text-center py-12">
              <p className="text-navy-500">Select a project to view sprint burndowns.</p>
            </section>
          )}

          {loadingProject && (
            <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6 text-center py-12">
              <p className="text-navy-500">Loading project data...</p>
            </section>
          )}

          {projectError && (
            <section className="bg-white rounded-xl shadow-sm border border-red-200/40 p-6">
              <p className="text-red-600 text-sm">{projectError}</p>
            </section>
          )}

          {projectConfig && !loadingProject && (
            <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6">
              <h2 className="text-lg font-serif font-semibold text-navy-900 mb-1">
                {projectConfig.title}
              </h2>
              <p className="text-xs text-navy-500 font-mono mb-4">
                Iteration field:{" "}
                {projectConfig.iterations.length > 0
                  ? `${projectConfig.iterations.length} iteration(s)`
                  : "NOT FOUND"}
                &middot; Size options: {projectConfig.sizeOptions.length}
                &middot; Status field: {projectConfig.statusFieldId ? "found" : "not found"}
              </p>
              {projectConfig.iterations.length === 0 && (
                <p className="text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded-lg mb-3">
                  No iteration field detected. Projects need an Iteration field with configured
                  iterations to show sprint burndowns.
                </p>
              )}
              <button
                type="button"
                onClick={() => fetchProject()}
                className="px-3 py-1.5 text-xs font-medium text-navy-700 bg-navy-100 rounded-lg hover:bg-navy-200 transition-colors"
              >
                Refresh data
              </button>
            </section>
          )}

          {sprintBurndowns.length === 0 && !loadingProject && selectedProjectId && (
            <section className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-6 text-center py-12">
              <p className="text-navy-500 mb-2">No sprint data available for this project.</p>
              <p className="text-xs text-navy-400 font-mono">
                {projectConfig
                  ? `Iterations: ${projectConfig.iterations.length} · sprintBurndowns.length: ${sprintBurndowns.length}`
                  : "Project config not loaded"}
              </p>
              {projectError && <p className="text-xs text-red-600 mt-2">Error: {projectError}</p>}
            </section>
          )}

          {sprintBurndowns.length > 0 && (
            <>
              {/* Iteration selector */}
              <div className="bg-white rounded-xl shadow-sm border border-navy-200/40 p-4">
                <label className="block text-xs font-mono font-medium text-navy-500 uppercase tracking-wider mb-2">
                  Select iteration ({sprintBurndowns.length} available)
                </label>
                <select
                  value={selectedIterationId ?? ""}
                  onChange={(e) => setSelectedIterationId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-400 bg-white text-navy-900"
                >
                  {sprintBurndowns.map((sb) => (
                    <option key={sb.sprintId} value={sb.sprintId}>
                      {sb.sprintName} ({sb.startDate} → {sb.endDate}) — {sb.totalPoints} pts
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected iteration chart */}
              {selectedBurndown && <SprintCard burndown={selectedBurndown} />}
            </>
          )}

          {sprintBurndowns.length > 0 && !selectedBurndown && selectedIterationId && (
            <section className="bg-white rounded-xl shadow-sm border border-red-200/40 p-6">
              <p className="text-red-600 text-xs">
                Selected iteration "{selectedIterationId}" not found in burndowns.
              </p>
            </section>
          )}

          {/* Unassigned items */}
          {unassignedItems.length > 0 && <UnassignedCard items={unassignedItems} />}
        </div>
      </div>
    </div>
  );
}
