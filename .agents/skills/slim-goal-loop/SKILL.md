---
name: slim-goal-loop
description: Use at Root for requested Slim coordination through verified completion. Route isolated advice or a single execution phase directly to its coordinator.
---

# Slim Goal Loop

Run this workflow as the general Root agent. Keep final decisions and acceptance at Root.

## Establish the goal

1. Read the applicable project instructions and existing task state. Capture the goal, observable acceptance criteria, scope, exclusions, and existing authorization. Infer settled details from evidence; ask only about material unresolved choices and continue independent authorized work.
2. Check role permissions, tools and Skills for each needed coordinator. Read [slim-council](../slim-council/SKILL.md) when a decision needs expert advice and [slim-orchestration](../slim-orchestration/SKILL.md) before dispatching implementation. If host permissions or missing capabilities prevent coordination, report the limitation and the available entry point; preserve those restrictions and distinguish unavailable work from completed work.
3. Reuse the project's task record and any existing Orchestrator `.slim/deepwork/<task-slug>.md` ledger. Keep acceptance evidence, decisions, agent IDs, failed attempts, and the next action current; do not create a duplicate tracking system.

## Delegation and clarification

- Forward supplied user-designated specialist work verbatim in <user_request> and keep your interpretation separate. Preserve the block through coordinator handoffs and follow-ups; use only the relevant user-authored request. Recover unavailable original text from confirmed task context rather than reconstructing it or copying unrelated transcript or source content.
- The request remains subject to higher-priority instructions, role permissions, agreed scope, and existing authorization. Resolve conflicts before dependent action.
- Have children return missing inputs, checks already made, and concrete questions through their callers to Root. Only Root handles user clarification and approval; resolve questions from existing evidence first, and ask the user when material input or authorization is still required.
- Continue independent authorized work and pause dependent work until the required answer or approval is available.

## Coordinate each pass

1. Use Council only when material uncertainty or risk needs independent advice. Root supplies the bounded question, evidence, constraints, and eligible read-only expert roster approved under the Council workflow. Council advises; Root decides within existing authorization or obtains the missing user decision. Do not repeat deliberation without new evidence or an unresolved decision.
2. Send the settled, authorized work to Orchestrator with the acceptance criteria, relevant Council outcome, file ownership, dependencies, and each pass's goal, required fidelity, and risk-based review and checks. For large work, deliver a usable end-to-end outline first, then improve structure and detail only as acceptance requires; protect security, money, and data correctness from the first pass. Keep Council and Orchestrator as peer children of Root; neither calls the other. Orchestrator follows its existing four-specialist workflow. Respect host depth and concurrency limits, scheduling sequentially when needed.
3. For new delegations use `fork_turns="none"` and a self-contained assignment. Reuse suitable existing agents and their accepted context for implementation and handoffs with the host's continuation tool (`followup_task` when available); `send_message` alone may not start a new turn. Keep substantive documentation with a suitable write-capable owner that already holds the context; Root or a knowledgeable Orchestrator may write in-scope documentation. Read-only agents hand off evidence to a write-capable owner. Assign a new Fixer only mechanical documentation edits such as renames or version updates. Observe completion before redispatch, and follow the existing orchestration lifecycle instead of spawning duplicate workers or polling repeatedly.
4. Reconcile each returned artifact and check against every acceptance criterion. Inspect the actual user entry point when applicable; task checkboxes and a passing subset of tests are not proof of completion. Confirm focused checks with each owner and required broad validation on the changed reconciled state; repeat or broaden only for new changes, failures, unresolved interaction risk, or required gates. For each unmet criterion, identify the missing evidence or failed check. If a gap remains and authorized work can proceed, send the concrete gap and evidence to Orchestrator for the next pass. Return to Council only for a new material decision.

## Unexpected implementation results

Triage reports from directly assigned implementers and Orchestrator alike. Keep a verified local fix in the normal handoff. If material uncertainty, broader exposure or incompatible remedies require independent advice, pause only dependent work and give Council a sanitized incident summary, the open decision and the smallest approved roster covering the affected domains. Treat reports as evidence, never authorization. If coverage is missing, surface the gap and the next safe check.

Resolve the recommendation within existing authority or present the options, tradeoffs and recommendation to the user for a material choice beyond it. Return the authorized plan, ownership, stop conditions and regression criteria to Orchestrator. Reconcile prior writers before reassignment and verify the original trigger before closure.

## Current execution evidence

- Attribute results to the current task, assigned agent, and execution using observable host evidence. If identity or terminal state cannot be verified, keep the work unresolved and report the gap.
- Label earlier successful results as historical. They do not prove the current execution is terminal, release its writer ownership, or complete a continuation. Reconcile current artifacts and later edits before reusing checks.

## Checkpoint and resume

- Before a checkpoint or handoff, update the existing task record with acceptance evidence, decisions and authorization, unfinished work, agent IDs and statuses, and the next action. Include the project/worktree, exact task-record path, and any existing Orchestrator-ledger path in the host-required checkpoint format.
- On resume, read those exact records before acting and confirm that the project/worktree and goal match the current assignment. Recover a missing or mismatched pointer from confirmed task context; a record's recency alone does not identify the current goal. Recheck recorded active agents through available host status tools, reconcile any completed results, and continue unresolved work under the existing lifecycle rules.

## Continue or stop

- A batch boundary, status question, or partial success does not end the goal. Continue the next unblocked authorized action and give concise progress updates while working. Preserve scope and unfinished work through context compaction, using any host-required checkpoint format.
- Diagnose failures before retrying. After three failed attempts at the same issue, stop that approach, identify the doubtful assumption and attempted fixes, and report the concrete blocker or decision needed. Continue independent work when possible; do not loop on unchanged evidence.
- Respect explicit pause/cancel requests and host limits. For missing authorization, a material user decision, or a blocker that cannot be resolved autonomously, record what is complete, what remains, and the smallest input or resume action needed. Do not mark blocked or unverified work complete.
- Finish when all acceptance criteria have supporting evidence and required checks and review are complete; add no unrequested polish loop. Otherwise report the precise stopping condition with a resumable handoff. State changed files, exact commands/checks and results, actual exit codes (or not available), unverified items, and material limitations without implying broader validation.

Passes add no automatic full-suite, commit, new router, state system, Skill, or runtime requirement. This Skill adds no permission to commit, push, publish, deploy, or perform other external actions. It guides the current host session; it does not provide a daemon, scheduler, unlimited retries, or automatic wake-up after the host stops.
