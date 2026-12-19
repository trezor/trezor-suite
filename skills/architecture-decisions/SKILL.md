---
name: architecture-decisions
description: Follow accepted Architecture Decision Records when planning, implementing, or reviewing changes. Use before choosing an approach or reviewing any change.
---

# Architecture decisions

Before choosing an approach, check the ADR index below. Read each ADR in full if its scope or
reading conditions match the task. Recheck the index if the task expands to other areas.

Follow applicable accepted decisions and constraints, even where existing code uses older patterns.
Apply them within the task's scope; do not start unrelated migrations. If a task conflicts with an
accepted ADR, stop, explain the conflict with a link to the decision, and ask the user before
proceeding. Use the [ADR process](../../docs/adr/README.md) to propose a replacement when a decision
needs to change. Do not rewrite accepted decisions unless the ADR explicitly marks itself as a
living document.

## ADR index

The index routes reading; the ADRs define the decisions. Every ADR merged in `docs/adr/` is
accepted, and the status in this index is authoritative. Unmerged ADR proposals in open pull
requests are context only and must not be enforced as accepted decisions.

| ADR                                                                                                                         | Status                     | Applies to                                                                                                           | Read when                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ADR-001: Separate application composition from reusable building blocks](../../docs/adr/001-separate-app-and-lego-code.md) | Accepted                   | Suite app composition, reusable packages, and network modules.                                                       | Adding, moving, or splitting packages; changing dependencies or app wiring; deciding where reusable code belongs.                                   |
| [ADR-002: Ubiquitous Language](../../docs/adr/002-ubiquitous-language.md)                                                   | Accepted                   | Domain terminology, the [glossary](../../docs/ubiquitous-language.md), and associated TypeScript types across Suite. | Naming or modeling a concept defined in the glossary, or touching code that uses its deprecated aliases; changing glossary entries or their JSDoc.  |
| [ADR-003: Network modularization: abstract networks at the feature level](../../docs/adr/003-network-modularization.md)     | Accepted (living document) | Network modules under `networks/`, feature contracts, and network-specific code across Suite.                        | Adding or changing network support; removing `networkType` branches from shared features; designing network module contracts or feature boundaries. |

## Keep the index current

Add an entry in the PR that merges an accepted ADR. Keep its status, scope, and reading conditions
in sync with the decision, replace superseded entries with their successors, and never list rejected
proposals. Neither rejected nor superseded decisions are binding.
