import { useState, useCallback } from "react";
import type {
  GitHubProjectSummary,
  GitHubProjectConfig,
  SprintBurndown,
  UnassignedItemInfo,
} from "../core/types";
import { listProjects, fetchProjectDetail, computeSprintBurndowns } from "../core/github";

interface UseGitHubProjectsReturn {
  token: string | null;
  setToken: (token: string) => void;
  clearToken: () => void;

  projects: GitHubProjectSummary[];
  loadingProjects: boolean;
  projectsError: string | null;
  fetchProjects: () => Promise<void>;

  selectedProjectId: string | null;
  selectProject: (id: string) => void;

  projectConfig: GitHubProjectConfig | null;
  sprintBurndowns: SprintBurndown[];
  unassignedItems: UnassignedItemInfo[];
  loadingProject: boolean;
  projectError: string | null;
  fetchProject: () => Promise<void>;
}

export function useGitHubProjects(): UseGitHubProjectsReturn {
  const [token, setTokenState] = useState<string | null>(() => {
    try {
      return localStorage.getItem("ohmy-charts-gh-token");
    } catch {
      return null;
    }
  });

  const [projects, setProjects] = useState<GitHubProjectSummary[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [projectConfig, setProjectConfig] = useState<GitHubProjectConfig | null>(null);
  const [sprintBurndowns, setSprintBurndowns] = useState<SprintBurndown[]>([]);
  const [unassignedItems, setUnassignedItems] = useState<UnassignedItemInfo[]>([]);
  const [loadingProject, setLoadingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  const setToken = useCallback((newToken: string) => {
    setTokenState(newToken);
    try {
      localStorage.setItem("ohmy-charts-gh-token", newToken);
    } catch {
      // localStorage unavailable
    }
  }, []);

  const clearToken = useCallback(() => {
    setTokenState(null);
    try {
      localStorage.removeItem("ohmy-charts-gh-token");
    } catch {
      // localStorage unavailable
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    setLoadingProjects(true);
    setProjectsError(null);
    try {
      const result = await listProjects(token);
      setProjects(result);
    } catch (err) {
      setProjectsError(err instanceof Error ? err.message : "Failed to fetch projects");
    } finally {
      setLoadingProjects(false);
    }
  }, [token]);

  const selectProject = useCallback((id: string) => {
    setSelectedProjectId(id);
  }, []);

  const fetchProject = useCallback(async () => {
    if (!token || !selectedProjectId) return;
    setLoadingProject(true);
    setProjectError(null);
    setProjectConfig(null);
    setSprintBurndowns([]);
    setUnassignedItems([]);
    try {
      const { config, rawItems, unmatchedSizeNames, hasMoreItems } = await fetchProjectDetail(
        token,
        selectedProjectId,
      );
      setProjectConfig(config);
      const result = computeSprintBurndowns(config, rawItems, unmatchedSizeNames);
      console.log("[GitHub] computeSprintBurndowns result:", result);
      const { sprintBurndowns: burndowns, unassignedItems: unassigned } = result;
      if (hasMoreItems && burndowns.length > 0) {
        burndowns[0].warnings.push(
          "Project has 100+ items; results may be incomplete without pagination.",
        );
      }
      setSprintBurndowns(burndowns);
      setUnassignedItems(unassigned);
    } catch (err) {
      setProjectError(err instanceof Error ? err.message : "Failed to fetch project");
    } finally {
      setLoadingProject(false);
    }
  }, [token, selectedProjectId]);

  return {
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
  };
}
