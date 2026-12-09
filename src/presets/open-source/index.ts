import { storedTemplate } from "../template-document.ts";
import type { CommandHandlerContext } from "@unbrained/pm-cli/sdk";

import {
  applyPreset,
  type PresetSettingsPatch,
  type PresetTemplateMap,
} from "../shared.ts";

/**
 * The settings patch for the open-source preset.
 *
 * The host's `default` governance preset derives enforcement and metadata
 * policy for community contribution flow. The default create type is `Issue`
 * and new items are prefixed `oss-`. No testing block is set.
 */
export const SETTINGS = {
  id_prefix: "oss-",
  governance: {
    preset: "default",
    create_default_type: "Issue",
  },
  validation: {
    sprint_release_format: "warn",
  },
} satisfies PresetSettingsPatch;

/**
 * The templates the open-source preset installs: a community `bug-report`, a
 * `feature-request`, and a `good-first-issue` scoped for a first-time
 * contributor.
 */
export const TEMPLATES = {
  "bug-report.json": storedTemplate("bug-report", {
    type: "Issue",
    priority: "2",
    tags: "bug,community",
    reporter: "TBD",
    affectedVersion: "TBD",
    component: "TBD",
    reproSteps: "1. TBD",
    expectedResult: "TBD",
    actualResult: "TBD",
    acceptanceCriteria:
      "Maintainer can reproduce or has enough detail to classify the report.",
    body:
      "## Summary\nTBD\n\n## Reproduction\nTBD\n\n## Environment\nTBD\n\n## Upstream Issue\nTBD\n\n## Logs or Screenshots\nTBD\n",
  }),
  "feature-request.json": storedTemplate("feature-request", {
    type: "Feature",
    priority: "2",
    tags: "feature-request,community",
    value: "TBD",
    impact: "TBD",
    whyNow: "TBD",
    acceptanceCriteria:
      "Scope is clear, alternatives are considered, and maintainers can decide on next action.",
    body:
      "## Requested By\nTBD\n\n## Use Case\nTBD\n\n## Proposed Solution\nTBD\n\n## Alternatives\nTBD\n\n## Upstream Issue\nTBD\n\n## Milestone\nTBD\n",
  }),
  "good-first-issue.json": storedTemplate("good-first-issue", {
    type: "Task",
    priority: "3",
    tags: "good-first-issue,help-wanted,contributor-friendly",
    estimatedMinutes: "120",
    acceptanceCriteria:
      "Issue is scoped for a first-time contributor and includes validation steps.",
    body:
      "## Task\nTBD\n\n## Skill Level\nbeginner\n\n## Relevant Files\nTBD\n\n## Mentorship Contact\nTBD\n\n## Related Docs\nTBD\n\n## Validation\nTBD\n",
  }),
} satisfies PresetTemplateMap;

/**
 * Command handler for the open-source setup command: delegates the settings,
 * templates, and next-steps to {@link applyPreset}.
 */
export async function runOpenSourceSetup(context: CommandHandlerContext): Promise<void> {
  await applyPreset(context, {
    presetId: "open-source",
    label: "Open source",
    settings: SETTINGS,
    templates: TEMPLATES,
    nextSteps: [
      'pm create --template bug-report --title "Investigate community bug"',
      'pm create --template feature-request --title "Evaluate feature request"',
      'pm create --template good-first-issue --title "Prepare contributor task"',
      "pm list",
    ],
  });
}
