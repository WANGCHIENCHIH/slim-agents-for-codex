import { coreSpecialists } from "./core-specialists.js";
import { council } from "./council.js";
import { orchestrator } from "./orchestrator.js";
import type { RoleContract } from "../types.js";

const verificationAssignment = `## Verification

- Run only validation assigned by the Orchestrator; do not broaden it automatically.
- Report validation results and skips accurately, with exact commands/checks, actual exit codes (or not available), and unverified items.`;

// Selective portable contract reviewed from alvinunreal/oh-my-opencode-slim
// v3.0.5 at commit fc76b4fc1f41520c0923916564f7a3ef51f5bc7b; host runtime excluded.
export const currentRoleContract: RoleContract = {
  roleOrder: ["orchestrator", "oracle", "explorer", "designer", "fixer", "council"],
  roles: {
    orchestrator: {
      ...orchestrator,
      disabledMcps: ["exa", "context7", "grep"],
      instructions: `${orchestrator.instructions}

## Verification Ownership

- Every delegation names a validation owner and allowed scope.
- Assign focused checks to the specialist that owns the change.
- Reconcile all writer lanes before final validation.
- Run required broad validation once on each changed reconciled state; each lane or pass need not repeat the full suite.
- Reuse still-valid evidence; repeat or broaden checks only when the final state changed, a failure or unresolved interaction risk warrants it, or a required gate demands it.`,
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
    council,
  },
};
