# Coding project delivery conditions

Use this document for material requirement changes or a selected OpenSpec lifecycle task.
For settled maintenance, follow AGENTS.md directly.
It defines required outcomes, not a fixed sequence of stages. Execution methods, authorization
and record keeping follow [AGENTS.md](../../AGENTS.md). This repository uses OpenSpec;
copying these rules does not initialize it.

## Requirements and tasks

- Record the selected direction, agreed behavior, constraints and scenarios in the existing
  requirements system, with verifiable tasks and necessary dependencies. Keep exploratory
  questions and option selection in task discussion; retain the rationale and tradeoffs needed
  to explain the selected design. Reuse artifacts and links; choose one-pass or incremental
  preparation to fit the task.
- When OpenSpec artifact requirements or readiness are unknown or have changed, use
  `openspec status --change "<name>" --json` and
  `openspec instructions "<artifact-id>" --change "<name>" --json` to identify required artifacts.
  Artifact language and formatting belong in `openspec/config.yaml`.
- Resolve blocked apply state before implementing a selected OpenSpec change; repair authorized
  missing artifacts and recheck readiness. Verify tasks before marking them complete.
- Check only prerequisites needed for the task. Missing optional skills do not block work;
  unavailable required tools block only dependent work. Installation or workflow initialization
  must fit the existing authorization and project setup conventions.

## Completion evidence

- Compare the actual deliverable with accepted requirements and applicable scenarios.
  Complete affected checks and review under [AGENTS.md](../../AGENTS.md#verification-and-review);
  resolve actionable findings or obtain explicit acceptance of them.

## Authorized archive

OpenSpec archive requires task authorization, completed implementation and review, and user
acceptance of remaining warnings. Inspect `openspec status --change "<name>" --json`, run
`openspec validate "<name>" --strict`, and compare proposal, specs, design and tasks with
implementation evidence. Synchronize accepted deltas with main specs before archive.
Verify synchronization and archive separately, then update the originating record's status.

## Authorized release or deployment

Follow the project's release, deployment and recovery requirements for the authorized target,
including required regression, operational and postdeployment checks. Keep actual results
and remaining work in the owning record. Local tests, document updates and OpenSpec archive
do not establish deployed acceptance or authorize external actions.
