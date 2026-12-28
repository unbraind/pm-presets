/**
 * registry.ts — exposes all 7 presets to the pm CLI extension system.
 *
 * Each entry describes the preset's command name, flags, settings, and
 * templates so callers can enumerate them without running the command.
 */
export { SETTINGS as bugTriageSettings, TEMPLATES as bugTriageTemplates, runBugTriageSetup } from "./presets/bug-triage/index.js";
export { SETTINGS as indieDevSettings, TEMPLATES as indieDevTemplates, runIndieDevSetup } from "./presets/indie-dev/index.js";
export { SETTINGS as openSourceSettings, TEMPLATES as openSourceTemplates, runOpenSourceSetup } from "./presets/open-source/index.js";
export { SETTINGS as softwareSprintSettings, TEMPLATES as softwareSprintTemplates, runSoftwareSprintSetup } from "./presets/software-sprint/index.js";
export { SETTINGS as startupRoadmapSettings, TEMPLATES as startupRoadmapTemplates, PARAMETERS as startupRoadmapParameters, runStartupRoadmapSetup } from "./presets/startup-roadmap/index.js";
export { SETTINGS as kanbanSettings, TEMPLATES as kanbanTemplates, ITEM_TYPES as kanbanItemTypes, runKanbanSetup } from "./presets/kanban/index.js";
export { SETTINGS as agentWorkflowSettings, TEMPLATES as agentWorkflowTemplates, ITEM_TYPES as agentWorkflowItemTypes, runAgentWorkflowSetup } from "./presets/agent-workflow/index.js";
import { PARAMETERS as startupRoadmapParameters } from "./presets/startup-roadmap/index.js";
/**
 * Each bundled preset's typed parameter binding manifest (empty = no parameters).
 *
 * The single authoring source of truth: the catalog, apply path, diff and seed
 * resolution all read the declaration from here so a parameter is declared once
 * and resolved consistently through settings, templates and seeds.
 */
export const PRESET_PARAMETERS = {
    "bug-triage": [],
    "indie-dev": [],
    "open-source": [],
    "software-sprint": [],
    "startup-roadmap": startupRoadmapParameters,
    "kanban": [],
    "agent-workflow": [],
};
/**
 * Every bundled preset with the command that installs it. Listing, lookup by id and validation all read it, so a preset
 * missing here is invisible; an entry without raw exports makes listing fail.
 */
export const PRESET_REGISTRY = [
    {
        id: "bug-triage",
        displayName: "Bug Triage",
        description: "Strict governance for production incidents, hotfixes, and mandatory root-cause metadata.",
        command: "triage-setup",
        idPrefix: "bug-",
        governance: "custom",
        templates: ["incident", "hotfix-task", "regression"],
    },
    {
        id: "indie-dev",
        displayName: "Indie Dev",
        description: "Minimal-ceremony workspace for solo developers and personal projects.",
        command: "indie-setup",
        idPrefix: "indie-",
        governance: "minimal",
        templates: ["idea", "task"],
    },
    {
        id: "open-source",
        displayName: "Open Source",
        description: "Issue triage, milestone releases, and contributor-friendly templates for OSS maintainers.",
        command: "oss-setup",
        idPrefix: "oss-",
        governance: "default",
        templates: ["bug-report", "feature-request", "good-first-issue"],
    },
    {
        id: "software-sprint",
        displayName: "Software Sprint",
        description: "Sprint-based team workflow with epics, features, tasks, and bugs.",
        command: "sprint-setup",
        idPrefix: "sprint-",
        governance: "default",
        templates: ["epic", "feature", "task", "bug"],
    },
    {
        id: "startup-roadmap",
        displayName: "Startup Roadmap",
        description: "Investor-grade milestones, strategic initiatives, and quarterly planning for startups.",
        command: "roadmap-setup",
        idPrefix: "road-",
        governance: "custom",
        templates: ["initiative", "feature", "milestone"],
    },
    {
        id: "kanban",
        displayName: "Kanban",
        description: "Continuous-flow board with backlog/ready/in-progress/review/done and WIP-friendly card templates.",
        command: "kanban-setup",
        idPrefix: "kan-",
        governance: "minimal",
        templates: ["card", "expedite", "blocked"],
    },
    {
        id: "agent-workflow",
        displayName: "Agent Workflow",
        description: "AI agent project management: delegated agent runs, prompt experiments, and eval suites with a custom AgentRun item type.",
        command: "agent-setup",
        idPrefix: "agent-",
        governance: "default",
        templates: ["agent-task", "prompt-experiment", "eval-run"],
    },
];
//# sourceMappingURL=registry.js.map