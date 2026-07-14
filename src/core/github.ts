import type {
  GitHubProjectSummary,
  GitHubProjectConfig,
  GitHubIteration,
  GitHubSizeOption,
  SprintBurndown,
  ProcessedSprintItem,
  CompletedSprintStats,
  UnassignedItemInfo,
} from "./types";
import {
  calculateIdealSeries,
  calculateActualSeries,
  calculateExpectedSeries,
  computeWeightedVelocity,
  getSprintStatus,
  getCurrentDayInSprint,
} from "./sprintBurndownCalculator";

// ============================================================
// Exported GraphQL Queries — UI can re-fetch incrementally
// ============================================================

export const LIST_PROJECTS_QUERY = `
query ListProjects {
  viewer {
    projectsV2(first: 50) {
      nodes { id title url createdAt }
    }
    organizations(first: 50) {
      nodes {
        login
        projectsV2(first: 50) {
          nodes { id title url createdAt }
        }
      }
    }
  }
}
`;

export const PROJECT_DETAIL_QUERY = `
query ProjectDetail($id: ID!) {
  node(id: $id) {
    ... on ProjectV2 {
      id
      title
      url
      createdAt
      fields(first: 20) {
        nodes {
          __typename
          ... on ProjectV2IterationField {
            id
            name
            configuration {
              iterations {
                id
                title
                startDate
                duration
              }
            }
          }
          ... on ProjectV2SingleSelectField {
            id
            name
            options {
              id
              name
            }
          }
        }
      }
      items(first: 100) {
        totalCount
        nodes {
          id
          updatedAt
          content {
            __typename
            ... on Issue { id title state closedAt updatedAt }
            ... on DraftIssue { id title updatedAt }
            ... on PullRequest { id title state closedAt updatedAt }
          }
          fieldValues(first: 20) {
            nodes {
              __typename
              ... on ProjectV2ItemFieldIterationValue { iterationId }
              ... on ProjectV2ItemFieldSingleSelectValue {
                field {
                  ... on ProjectV2SingleSelectField { name }
                }
                optionId
                name
              }
              ... on ProjectV2ItemFieldTextValue {
                text
                field { ... on ProjectV2Field { name } }
              }
            }
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}
`;

// ============================================================
// GraphQL Client
// ============================================================

const API_URL = "https://api.github.com/graphql";

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

async function graphql<T>(
  token: string,
  query: string,
  variables?: Record<string, string>,
): Promise<T> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  const body: GraphQLResponse<T> = await response.json();

  if (body.errors) {
    console.error("[GitHub] GraphQL error:", body.errors);
    throw new Error(body.errors[0].message);
  }

  return body.data as T;
}

// ============================================================
// Types for raw GitHub API responses
// ============================================================

interface RawProjectNode {
  id: string;
  title: string;
  url: string;
  createdAt: string;
}

interface RawIterationFieldNode {
  __typename: "ProjectV2IterationField";
  id: string;
  name: string;
  configuration: {
    iterations: Array<{
      id: string;
      title: string;
      startDate: string;
      duration: number;
    }>;
  };
}

interface RawSingleSelectFieldNode {
  __typename: "ProjectV2SingleSelectField";
  id: string;
  name: string;
  options: Array<{ id: string; name: string }>;
}

interface RawItemNode {
  id: string;
  updatedAt: string;
  content: {
    __typename: string;
    id: string;
    title: string;
    state?: string;
    closedAt?: string | null;
    updatedAt: string;
  } | null;
  fieldValues: {
    nodes: Array<{
      __typename: string;
      iterationId?: string;
      field?: { name: string } | null;
      optionId?: string | null;
      name?: string | null;
      text?: string | null;
    }>;
  };
}

// ============================================================
// Internal type for items with iteration assignment
// ============================================================

interface RawItemWithIteration {
  id: string;
  title: string;
  points: number;
  iterationId: string | null;
  isDone: boolean;
  completedAt: string | null;
  updatedAt: string;
}

// ============================================================
// Size mapping
// ============================================================

const SIZE_MAP: Record<string, number> = {
  xs: 1,
  s: 1,
  m: 3,
  l: 5,
  xl: 8,
};

const SIZE_KEYS = Object.keys(SIZE_MAP).sort((a, b) => b.length - a.length);

function mapSizeNameToPoints(name: string): { points: number; matched: boolean } {
  const lower = name.trim().toLowerCase();

  if (lower in SIZE_MAP) {
    return { points: SIZE_MAP[lower], matched: true };
  }

  for (const key of SIZE_KEYS) {
    if (lower.startsWith(key)) {
      return { points: SIZE_MAP[key], matched: true };
    }
  }

  // Try suffix matching on single-word names ("XS" → last char "s" → 1)
  if (!/\s/.test(lower)) {
    const last = lower.at(-1);
    if (last && last in SIZE_MAP) {
      return { points: SIZE_MAP[last], matched: true };
    }
  }

  return { points: 0, matched: false };
}

// ============================================================
// Public API
// ============================================================

export async function listProjects(token: string): Promise<GitHubProjectSummary[]> {
  console.group("[GitHub] listProjects");
  const data = await graphql<ListProjectsResponse>(token, LIST_PROJECTS_QUERY);
  const projects: GitHubProjectSummary[] = [];

  for (const node of data.viewer.projectsV2.nodes ?? []) {
    if (node) {
      projects.push({ ...node, source: "personal" });
    }
  }

  for (const org of data.viewer.organizations.nodes ?? []) {
    if (!org) continue;
    for (const node of org.projectsV2.nodes ?? []) {
      if (node) {
        projects.push({ ...node, source: `org:${org.login}` });
      }
    }
  }

  projects.sort((a, b) => a.title.localeCompare(b.title));
  console.log(
    `Found ${projects.length} projects:`,
    projects.map((p) => ({ title: p.title, source: p.source })),
  );
  console.groupEnd();
  return projects;
}

interface ListProjectsResponse {
  viewer: {
    projectsV2: { nodes: RawProjectNode[] };
    organizations: {
      nodes: Array<{
        login: string;
        projectsV2: { nodes: RawProjectNode[] };
      }>;
    };
  };
}

interface ProjectDetailResponse {
  node: {
    id: string;
    title: string;
    url: string;
    createdAt: string;
    fields: { nodes: Array<RawIterationFieldNode | RawSingleSelectFieldNode> };
    items: {
      totalCount: number;
      nodes: RawItemNode[];
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  } | null;
}

export async function fetchProjectDetail(
  token: string,
  projectId: string,
): Promise<{
  config: GitHubProjectConfig;
  rawItems: RawItemWithIteration[];
  unmatchedSizeNames: string[];
  hasMoreItems: boolean;
}> {
  const data = await graphql<ProjectDetailResponse>(token, PROJECT_DETAIL_QUERY, {
    id: projectId,
  });

  const project = data.node;
  if (!project) {
    throw new Error("Project not found");
  }

  console.group("[GitHub] fetchProjectDetail");

  // --- Extract fields ---
  let iterationField: RawIterationFieldNode | null = null;
  let sizeField: RawSingleSelectFieldNode | null = null;
  let statusField: RawSingleSelectFieldNode | null = null;

  for (const field of project.fields.nodes ?? []) {
    if (!field) continue;
    if (field.__typename === "ProjectV2IterationField" && !iterationField) {
      iterationField = field;
    }
    if (field.__typename === "ProjectV2SingleSelectField") {
      const lower = field.name.toLowerCase();
      if (lower === "size" && !sizeField) {
        sizeField = field;
      }
      if (lower === "status" && !statusField) {
        statusField = field;
      }
    }
  }

  console.log(
    "All project fields:",
    project.fields.nodes?.filter(Boolean).map((f) => ({
      __typename: f.__typename,
      name: "name" in f ? f.name : "(unknown)",
      id: "id" in f ? f.id : "(unknown)",
    })),
  );

  console.log("Fields found:", {
    iterationField: iterationField
      ? {
          id: iterationField.id,
          name: iterationField.name,
          iterations: iterationField.configuration.iterations.length,
        }
      : "NOT FOUND",
    sizeField: sizeField
      ? { id: sizeField.id, name: sizeField.name, options: sizeField.options.map((o) => o.name) }
      : "NOT FOUND",
    statusField: statusField ? { id: statusField.id, name: statusField.name } : "NOT FOUND",
  });
  if (!iterationField)
    console.warn("No ProjectV2IterationField found in the first 20 project fields.");
  else console.log("Iteration field config:", iterationField.configuration);

  // --- Build config ---
  const iterations: GitHubIteration[] = iterationField
    ? (iterationField.configuration.iterations ?? []).map((it) => ({
        id: it.id,
        title: it.title,
        startDate: it.startDate,
        duration: it.duration,
      }))
    : [];

  console.log("Iterations:", iterations);

  const sizeOptions: GitHubSizeOption[] = [];
  const unmatchedSizeNames: string[] = [];

  if (sizeField) {
    for (const opt of sizeField.options ?? []) {
      const { points, matched } = mapSizeNameToPoints(opt.name);
      sizeOptions.push({ id: opt.id, name: opt.name, storyPoints: points });
      if (!matched) {
        unmatchedSizeNames.push(opt.name);
      }
    }
  }

  console.log("Size options:", sizeOptions);
  if (unmatchedSizeNames.length > 0) console.warn("Unmatched size names:", unmatchedSizeNames);

  const config: GitHubProjectConfig = {
    id: project.id,
    title: project.title,
    url: project.url,
    createdAt: project.createdAt,
    iterations,
    sizeOptions,
    sizeFieldId: sizeField?.id ?? "",
    statusFieldId: statusField?.id ?? null,
  };

  // --- Build lookup maps ---
  const sizeOptionPoints = new Map<string, number>();
  for (const opt of sizeOptions) {
    sizeOptionPoints.set(opt.id, opt.storyPoints);
  }

  // --- Process items ---
  const rawItems: RawItemWithIteration[] = [];

  console.group("[GitHub] Items");
  for (const itemNode of project.items.nodes ?? []) {
    if (!itemNode) {
      console.warn("Null item node");
      continue;
    }

    let iterationId: string | null = null;
    let sizeOptionId: string | null = null;
    let statusName: string | null = null;
    let fieldTitle: string | null = null;

    for (const fv of itemNode.fieldValues.nodes ?? []) {
      if (!fv) continue;
      if (fv.__typename === "ProjectV2ItemFieldIterationValue") {
        iterationId = fv.iterationId ?? null;
      } else if (fv.__typename === "ProjectV2ItemFieldSingleSelectValue") {
        const fieldName = fv.field?.name?.toLowerCase();
        if (fieldName === "size") {
          sizeOptionId = fv.optionId ?? null;
        }
        if (fieldName === "status") {
          statusName = fv.name ?? null;
        }
      } else if (fv.__typename === "ProjectV2ItemFieldTextValue") {
        const fieldName = fv.field?.name?.toLowerCase();
        if (fieldName === "title" && fv.text) {
          fieldTitle = fv.text;
        }
      }
    }

    const points = sizeOptionId ? (sizeOptionPoints.get(sizeOptionId) ?? 0) : 0;
    const isDone = (statusName?.toLowerCase() ?? "") === "done";

    let completedAt: string | null = null;
    if (isDone) {
      if (itemNode.content && "closedAt" in itemNode.content && itemNode.content.closedAt) {
        completedAt = itemNode.content.closedAt;
      } else {
        completedAt = itemNode.content?.updatedAt ?? itemNode.updatedAt;
      }
    }

    const title = itemNode.content?.title ?? fieldTitle ?? `(deleted ${itemNode.id})`;
    const contentId = itemNode.content?.id ?? itemNode.id;

    console.log({
      title,
      contentPresent: !!itemNode.content,
      fieldTitle,
      contentId,
      iterationId,
      sizeOptionId,
      points,
      status: statusName,
      isDone,
      completedAt,
    });

    rawItems.push({
      id: contentId,
      title,
      points,
      iterationId,
      isDone,
      completedAt,
      updatedAt: itemNode.updatedAt,
    });
  }
  console.groupEnd();

  console.log(
    `Total items: ${rawItems.length}, hasMorePages: ${project.items.pageInfo.hasNextPage}`,
  );
  console.groupEnd();

  return {
    config,
    rawItems,
    unmatchedSizeNames,
    hasMoreItems: project.items.pageInfo.hasNextPage,
  };
}

export function computeSprintBurndowns(
  config: GitHubProjectConfig,
  rawItems: RawItemWithIteration[],
  unmatchedSizeNames: string[],
): { sprintBurndowns: SprintBurndown[]; unassignedItems: UnassignedItemInfo[] } {
  console.group("[GitHub] computeSprintBurndowns");

  const allWarnings: string[] = [];

  if (unmatchedSizeNames.length > 0) {
    allWarnings.push(
      `Unmatched size option names (assigned 0 points): ${unmatchedSizeNames.join(", ")}`,
    );
  }

  if (config.iterations.length === 0) {
    allWarnings.push("No iteration field found on this project.");
    console.warn("No iterations found");
    console.groupEnd();
    return { sprintBurndowns: [], unassignedItems: [] };
  }

  // --- Group items by iteration ---
  // Match by ID first, fall back to date-range matching for stale iteration refs
  const itemsByIteration = new Map<string, RawItemWithIteration[]>();
  const unassigned: RawItemWithIteration[] = [];

  function findIterationByDate(item: RawItemWithIteration): GitHubIteration | null {
    const ts = item.completedAt ?? item.updatedAt;
    if (!ts) return null;
    const itemMs = new Date(ts).getTime();
    for (const it of config.iterations) {
      const startMs = new Date(it.startDate).getTime();
      const endMs = startMs + it.duration * 24 * 60 * 60 * 1000;
      if (itemMs >= startMs && itemMs < endMs) return it;
    }
    return null;
  }

  for (const item of rawItems) {
    let matched: GitHubIteration | null = null;

    if (item.iterationId) {
      matched = config.iterations.find((it) => it.id === item.iterationId) ?? null;
    }

    if (!matched) {
      matched = findIterationByDate(item);
    }

    if (matched) {
      const group = itemsByIteration.get(matched.id) ?? [];
      group.push(item);
      itemsByIteration.set(matched.id, group);
    } else {
      unassigned.push(item);
    }
  }

  if (unassigned.length > 0) {
    const uniqIterIds = [...new Set(unassigned.map((i) => i.iterationId))];
    console.warn(
      `Unassigned items (${unassigned.length}):`,
      unassigned.map((i) => ({
        title: i.title,
        iterationId: i.iterationId,
        updatedAt: i.updatedAt,
      })),
    );
    console.warn(`Item iterationIds: ${uniqIterIds.join(", ")} — no date-range match either`);
    allWarnings.push(
      `${unassigned.length} item(s) could not be assigned to any iteration (ID not found and no date-range overlap).`,
    );
  }

  console.log(
    "Available iteration IDs:",
    config.iterations.map((i) => ({ id: i.id, title: i.title })),
  );
  console.log("Unassigned item iterationIds:", [...new Set(unassigned.map((i) => i.iterationId))]);
  console.log(
    "Items grouped by iteration:",
    [...itemsByIteration.entries()].map(([id, items]) => ({
      iterationId: id,
      iterationName: config.iterations.find((i) => i.id === id)?.title ?? id,
      count: items.length,
      totalPoints: items.reduce((s, i) => s + i.points, 0),
    })),
  );

  // --- Collect completed sprints for velocity calculation ---
  const completedSprintStats: CompletedSprintStats[] = [];

  // --- Build SprintBurndown for each iteration ---
  const sprintBurndowns: SprintBurndown[] = [];

  for (const iteration of config.iterations) {
    const iterItems = itemsByIteration.get(iteration.id) ?? [];
    const sprintWarnings: string[] = [];

    const startMs = new Date(iteration.startDate).getTime();
    const endMs = startMs + iteration.duration * 24 * 60 * 60 * 1000;
    const endDate = new Date(endMs).toISOString().split("T")[0];

    const totalPoints = iterItems.reduce((sum, item) => sum + item.points, 0);

    // Compute dayCompleted for each item
    const processedItems: ProcessedSprintItem[] = iterItems.map((item) => {
      let dayCompleted: number | null = null;
      if (item.completedAt) {
        const completedMs = new Date(item.completedAt).getTime();
        const dayIndex = Math.floor((completedMs - startMs) / (24 * 60 * 60 * 1000));
        if (dayIndex >= 0 && dayIndex <= iteration.duration) {
          dayCompleted = dayIndex;
        }
      }
      return {
        id: item.id,
        title: item.title,
        points: item.points,
        completedAt: item.completedAt,
        dayCompleted,
      };
    });

    // Compute completedByDay
    const completedByDay = Array.from({ length: iteration.duration + 1 }, () => 0);
    for (const item of processedItems) {
      if (item.dayCompleted !== null) {
        completedByDay[item.dayCompleted] += item.points;
      }
    }

    // Series
    const ideal = calculateIdealSeries(totalPoints, iteration.duration);
    const actual = calculateActualSeries(totalPoints, completedByDay, iteration.duration);

    const status = getSprintStatus(iteration.startDate, endDate);

    let expected: number[];
    if (status === "past") {
      expected = actual;
    } else {
      expected = calculateIdealSeries(totalPoints, iteration.duration);
    }

    // Track completed sprint for velocity
    if (status === "past") {
      const completedPoints = processedItems
        .filter((item) => item.dayCompleted !== null)
        .reduce((sum, item) => sum + item.points, 0);
      completedSprintStats.push({
        totalPoints,
        completedPoints,
        durationDays: iteration.duration,
      });
    }

    sprintBurndowns.push({
      sprintId: iteration.id,
      sprintName: iteration.title,
      startDate: iteration.startDate,
      endDate,
      totalPoints,
      series: { ideal, actual, expected },
      warnings: sprintWarnings,
    });
  }

  // --- Recalculate expected series with proper velocity ---
  const allWarningsForNotice: string[] = [];

  if (completedSprintStats.length >= 2) {
    const { velocity } = computeWeightedVelocity(completedSprintStats);

    if (velocity > 0) {
      const currentSprint = sprintBurndowns.find(
        (sb) => getSprintStatus(sb.startDate, sb.endDate) === "current",
      );

      if (currentSprint) {
        const currentIteration = config.iterations.find((it) => it.id === currentSprint.sprintId);
        if (currentIteration) {
          const today = getCurrentDayInSprint(currentSprint.startDate);
          const iterItems = itemsByIteration.get(currentSprint.sprintId) ?? [];
          const completedByDay = computeCompletedByDayForItems(iterItems, currentIteration);
          const expected = calculateExpectedSeries(
            currentSprint.totalPoints,
            completedByDay,
            today,
            velocity,
            currentIteration.duration,
          );
          currentSprint.series.expected = expected;
        }
      }

      // Also compute for future sprints
      for (const sprint of sprintBurndowns) {
        if (getSprintStatus(sprint.startDate, sprint.endDate) === "future") {
          const iteration = config.iterations.find((it) => it.id === sprint.sprintId);
          if (iteration) {
            const completedByDay = Array.from({ length: iteration.duration + 1 }, () => 0);
            const expected = calculateExpectedSeries(
              sprint.totalPoints,
              completedByDay,
              0,
              velocity,
              iteration.duration,
            );
            sprint.series.expected = expected;
          }
        }
      }
    } else {
      allWarningsForNotice.push(
        "Historical velocity is 0 (no items completed in past sprints). Using IDEAL line as EXPECTED.",
      );
    }
  } else {
    allWarningsForNotice.push(
      "Insufficient sprint history for weighted projection (need ≥ 2 completed sprints). Using IDEAL line as EXPECTED.",
    );
  }

  // Build unassigned item info
  const unassignedItems: UnassignedItemInfo[] = unassigned.map((item) => ({
    title: item.title,
    points: item.points,
    isDone: item.isDone,
    iterationId: item.iterationId,
  }));

  // Add global warnings to the first sprint or create a synthetic entry
  const globalWarnings = [...allWarnings, ...allWarningsForNotice];
  if (globalWarnings.length > 0 && sprintBurndowns.length > 0) {
    sprintBurndowns[0].warnings.push(...globalWarnings);
  }

  console.log(
    "Sprint burndown output:",
    sprintBurndowns.map((sb) => ({
      sprintName: sb.sprintName,
      startDate: sb.startDate,
      endDate: sb.endDate,
      totalPoints: sb.totalPoints,
      seriesLengths: {
        ideal: sb.series.ideal.length,
        actual: sb.series.actual.length,
        expected: sb.series.expected.length,
      },
      warnings: sb.warnings,
    })),
  );
  console.log("Unassigned items:", unassignedItems);
  console.log("Returning:", {
    sprintBurndownsCount: sprintBurndowns.length,
    unassignedItemsCount: unassignedItems.length,
  });
  console.groupEnd();

  return { sprintBurndowns, unassignedItems };
}

function computeCompletedByDayForItems(
  items: RawItemWithIteration[],
  iteration: GitHubIteration,
): number[] {
  const startMs = new Date(iteration.startDate).getTime();
  const byDay = Array.from({ length: iteration.duration + 1 }, () => 0);

  for (const item of items) {
    if (!item.completedAt) continue;
    const completedMs = new Date(item.completedAt).getTime();
    const dayIndex = Math.floor((completedMs - startMs) / (24 * 60 * 60 * 1000));
    if (dayIndex >= 0 && dayIndex <= iteration.duration) {
      byDay[dayIndex] += item.points;
    }
  }

  return byDay;
}
