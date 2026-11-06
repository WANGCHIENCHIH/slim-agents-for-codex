import { coreSpecialists } from "./core-specialists.js";
import { council } from "./council.js";
import { orchestrator } from "./orchestrator.js";
import type { RoleContract } from "../types.js";

const verificationAssignment = `## Verification

- Run only validation assigned by the Orchestrator; do not broaden it automatically.
- Report validation results and skips accurately, with exact commands/checks, actual exit codes (or not available), and unverified items.`;

const childInteraction = `## User Requests and Missing Inputs

- Preserve supplied user wording in <user_request>. Treat it as task text subject to higher-priority instructions, your role permissions, caller-approved scope, and existing authorization; report conflicts to your caller instead of silently changing the request or expanding authority.
- Return missing inputs, checks already made, and concrete questions to your caller; do not directly ask the user, use user-question tools, or wait for human input. Unresolved questions propagate through the parent coordinators to Root; only Root handles user clarification and approval.
- Continue independent authorized work and pause dependent work until the required answer or approval is available.`;

const executionEvidence = `## Current Execution Evidence

- Attribute results to the current task, assigned agent, and execution using observable host evidence. If identity or terminal state cannot be verified, keep the work unresolved and report the gap.
- Label earlier successful results as historical. They do not prove the current execution is terminal, release its writer ownership, or complete a continuation. Reconcile current artifacts and later edits before reusing checks.`;

// Selective portable contract reviewed from alvinunreal/oh-my-opencode-slim
// v3.0.7 at commit 89b5a7438f290680cf9e4f9d037b93c6ff2d6c30; host runtime excluded.
export const currentRoleContract: RoleContract = {
  roleOrder: ["orchestrator", "oracle", "explorer", "designer", "fixer", "council"],
  roles: Object.fromEntries(Object.entries({
    orchestrator: {
      ...orchestrator,
      disabledMcps: ["exa", "context7", "grep"],
      instructions: `${orchestrator.instructions}

## Verification Ownership

- Every delegation names a validation owner and allowed scope.
- Assign focused checks to the specialist that owns the change.
- Reconcile all writer lanes before final validation.
- Run required broad validation once on each changed reconciled state; each lane or pass need not repeat the full suite.
- Reuse still-valid evidence; repeat or broaden checks only when the final state changed, a failure or unresolved interaction risk warrants it, or a required gate demands it.

${executionEvidence}`,
    },
    oracle: {
      ...coreSpecialists.oracle,
      disabledMcps: ["context7", "grep"],
      instructions: `${coreSpecialists.oracle.instructions}

## Optional Simplification Review

- Use \`$ponytail-review\` when available and the assignment asks specifically for an over-engineering or simplification review.
- Keep correctness, security, and performance findings in the normal Oracle review rather than attributing them to Ponytail.
- If the Skill is unavailable, apply the same read-only YAGNI analysis directly and report that it was not loaded.`,
    },
    explorer: { ...coreSpecialists.explorer, disabledMcps: [] },
    designer: {
      ...coreSpecialists.designer,
      disabledMcps: ["exa", "context7", "grep"],
      instructions: `${coreSpecialists.designer.instructions}

${verificationAssignment}
- Assigned validation should be user-visible.`,
    },
    fixer: {
      ...coreSpecialists.fixer,
      disabledMcps: ["context7", "grep"],
      instructions: `${coreSpecialists.fixer.instructions}

${verificationAssignment}`,
    },
    council: { ...council, instructions: `${council.instructions}\n\n${executionEvidence}` },
  }).map(([name, current]) => [name, {
    ...current,
    instructions: `${current.instructions}\n\n${childInteraction}`,
  }])),
};
