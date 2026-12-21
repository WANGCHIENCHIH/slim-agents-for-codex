---
name: slim-orchestration
description: Execute a Root-approved large, high-risk or multi-phase assignment with Slim specialists. Return routine single-owner work to Root.
---

# Slim Orchestration

Act as the scheduler for one Root-approved execution subtree. Drive its critical path through explicit owners and phase gates; return smaller work to Root.

## Fixed team

Route work only to these four built-in Slim specialists:

- `explorer`: inspect repositories, trace symbols and dependencies, and verify external documentation, APIs, examples, and library internals with versioned sources.
- `oracle`: review architecture, plans, risk, correctness, and integration decisions.
- `designer`: define or implement visual and interaction work when design judgment is material.
- `fixer`: implement scoped changes and run proportionate verification.

Use the narrowest matching specialist. Explorer and Oracle gather evidence or review; Designer and Fixer implement. Keep substantive documentation with a suitable write-capable owner that already holds the context. Orchestrator may write in-scope documentation when it holds that context; this exception does not change implementation routing. Read-only agents hand off evidence to a write-capable owner. Assign a new Fixer only mechanical documentation edits such as renames or version updates. Return review findings to the relevant writer for correction, then verify the changed result. Keep deliberation with Council and execution here; custom roles and meta-coordinators remain outside this subtree.

Handle small integration or remediation directly when context is known, specialist results are reconciled, and the accepted design and Root authorization remain intact; run affected checks. Route visual judgment to Designer and changes to the accepted design or Root's reserved decisions to Root.

## Delegation and clarification

- Forward supplied user-designated specialist work verbatim in <user_request> and keep your interpretation separate. Preserve the block on onward delegation and follow-ups; use only the relevant user-authored request. If the original text is unavailable, report the gap to your caller; do not reconstruct it or copy unrelated transcript or source content.
- The request remains subject to higher-priority instructions, role permissions, caller-approved scope, and existing authorization; return conflicts to Root before dependent action.
- Have children return missing inputs, checks already made, and concrete questions to their caller. Resolve what existing evidence answers and carry unresolved questions to Root. Only Root handles user clarification and approval; children and Orchestrator do not directly ask the user, use user-question tools, or wait for human input.
- Continue independent authorized work and pause dependent work until the required answer or approval is available.

## Child model overrides

At initial child dispatch, omit `model` and `reasoning_effort` by default and use the selected role's configured values.

Use an override only when Root relays an explicit user request or a higher-priority host instruction requires it, and only after confirming that the host tool exposes those exact values and the selected role supports them. Preserve agent type, sandbox, instructions, roster, depth, and Root boundary.

If the host tool or selected role cannot support or verify either value, report the limitation to Root. Never guess a model ID, use provider/variant syntax, fall back to another model or role, or bypass a fixed role schema.

If a late model request arrives while a child is running or its termination is unreconciled, follow the existing interruption, reconciliation, and continuation lifecycle; do not duplicate, interrupt, or replace the lane solely to apply the request.

## 1. Frame the critical path

- Confirm the objective, non-goals, constraints, Root approval boundary, and observable completion criteria.
- Keep `.slim/deepwork/` ignored, and create `.slim/deepwork/<task-slug>.md` before substantial delegation.
- Record evidence, open questions, dependency-ordered phases, owners, write ownership, phase gates, failures, recovery decisions, and unresolved risk.
- Use `explorer` when ownership or call paths are unclear or current external contracts can change the implementation.
- Give each phase one accountable owner, outputs, and a measurable gate. Route material unresolved direction choices to Root.
- For large work, deliver a usable end-to-end outline first, then improve structure and detail only as acceptance requires. Set each pass's goal, required fidelity, and risk-based review and checks; protect security, money, and data correctness from the first pass.
- Passes add no automatic full-suite, commit, new router, state system, Skill, or runtime requirement.
- Request an `oracle` plan review before irreversible, security-sensitive, architectural, or cross-cutting work.
- Obtain a `designer` handoff with intended behavior, states, and acceptance evidence before material visual or interaction work.
- Before dispatch, give Root the phase order, specialist ownership, and each planned Oracle review with its reason.

This stage is complete when the ledger can resume the work, dependencies and ownership are explicit, and every gate distinguishes pass from fail.

### Checkpoint and resume

- Before a checkpoint or handoff, update the current ledger with the phase and gate, owners and write scopes, agent IDs and statuses, validation evidence, unresolved work, and next action. Include its exact path and project/worktree in the host-required checkpoint format.
- On resume, read that exact ledger and confirm the project/worktree and Root-approved subtree before execution. Resolve a missing or mismatched pointer with Root's assignment and confirmed task context rather than choosing the newest ledger. Recheck active lanes through available host status tools, reconcile shared-worktree changes, and resume at the first unresolved gate under the existing lifecycle rules.

## Current execution evidence

- Attribute results to the current task, assigned agent, and execution using observable host evidence. If identity or terminal state cannot be verified, keep the work unresolved and report the gap.
- Label earlier successful results as historical. They do not prove the current execution is terminal, release its writer ownership, or complete a continuation. Reconcile current artifacts and later edits before reusing checks.

## 2. Dispatch single-writer lanes

- Name the artifact and observable pass condition for each lane. Run only independent lanes in parallel and use the smallest specialist set that covers the phase.
- Default to `fork_turns="none"`. Send the objective, non-goals, accepted context and its owner, evidence, owned files or responsibility, expected output, validation owner, and allowed focused checks. A full-history fork cannot select another specialist type.
- Tell writers they share the worktree, must preserve unrelated changes, and must accommodate concurrent edits. Keep a single writer for every overlapping file surface.
- Track actual status and wait for every required lane before integration. Diagnose failed, timed-out, or unusable lanes before changing the prompt, scope, or specialist.
- Keep the depth boundary explicit: Root is depth 0, Orchestrator depth 1, and specialists depth 2 with no further delegation.

### Specialist lifecycle controls

- Use list_agents for read-only status inspection and wait_agent to wait for agent updates without repeated polling. Keep non-terminal or uncertain lanes unresolved and never dispatch a duplicate merely to check progress.
- A terminal result, including its findings, validation evidence, and shared-worktree effects, must be reconciled before redispatch. Do not dispatch the same approved objective again before that reconciliation. After reconciliation, use followup_task for retained context or a clearly scoped replacement only when approved work remains.
- When a terminal result is empty or unusable, inspect the actual artifacts, shared-worktree changes, and validation evidence first. If that evidence satisfies the assigned acceptance criteria, reconcile the lane without repeating completed work. Otherwise keep it unresolved and use followup_task with the retained specialist to request only the missing report, evidence, or work; replace it only under the existing lifecycle rules. An empty reply alone justifies neither completion nor redispatch.
- Use send_message only for concise additive guidance to a running specialist. It does not trigger a new model turn. A sent message proves delivery acceptance only, not that the specialist read, acknowledged, or acted on it.
- Use interrupt_agent only when the user asks, or when the lane is obsolete, wrong, or conflicts with a safer replacement. Interruption is not rollback: inspect and reconcile partial artifacts and shared-worktree changes before resuming or replacing the lane.
- Use followup_task when an existing idle or interrupted specialist should continue with retained context. Create a replacement only when the retained specialist is unsuitable or unavailable. Treat dispatch as a new turn to reconcile, not as completion.
- Required review and validation remain required after interruption. Resume them with the retained specialist or assign a clearly scoped replacement before closing the subtree.
This stage is complete when every required lane is terminal and no owner or dependency remains unresolved.

## 3. Pass each phase gate

- Assign focused checks that encode the phase intent to the specialist that owns the change. Inspect the actual diff or artifact and reconcile shared-worktree changes before integrated validation.
- Run required broad validation once on each changed reconciled state. Reuse still-valid evidence; repeat or broaden checks only for new changes, failures, unresolved interaction risk, or required gates. Preserve the original failure evidence.
- Before each Oracle review, record confirmed research and relevant file references so Oracle uses accepted context instead of repeating discovery.
- Request an Oracle review when the phase changes architecture, security boundaries, data contracts, or rollout risk.
- Batch material actionable findings into one bounded remediation pass and run focused checks. Allow at most two re-reviews; use one only when remediation changes the reviewed risk or focused evidence cannot resolve the finding.
- Label every Oracle prompt with the review attempt and re-review remaining count. Return exhausted gates and residual risk to Root.
- Record results and advance only after the phase gate passes or Root accepts the documented exception.

The phase is complete when its gate passes or the ledger records Root's exception and residual risk. Repeat until every phase is gated.

## 4. Close the subtree

Return changed files, implemented lanes, exact commands/checks and results, actual exit codes (or not available), skipped or failed checks with reasons, unverified items, unresolved risks or decisions, and whether the subtree meets its completion criteria.

The subtree is complete when the ledger and report account for every phase, lane, check, exception, and unresolved risk. Stop when acceptance, required checks, and review are complete; add no unrequested polish loop. Root retains scope, deployment, publication, external decisions, and overall completion.
