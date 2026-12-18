---
name: pr-description
description: Use when creating or editing a pull request description, or when pushing functional changes to an existing pull request.
---

# PR description

Reviewers read the diff. The description tells them what the change does and why, so they can check the diff against it.

## Write

- Fill the [PR description template](../../.github/pull_request_template.md) as it is. Keep its headings and add none.
- Description: a few sentences. What was wrong or missing and its cause, then what the change does about it.
- Name a function, file or flag only when the reviewer needs it to follow the reasoning.
- Add a caveat, follow-up or design decision only when a reviewer would otherwise ask about it.

## Leave out

- Ticket narrative: how the problem was found, who reported it, the course of the investigation.
- What the diff or GitHub already shows: file lists, commit lists, a restatement of each change.
- Validation claims: "tests pass", "lint passes", test plans, checklists. CI shows these.
- Headings, bold labels and sections the template does not have, such as What, Why, Cause, Fix, Changes, Summary, Validation or Test plan.
- Filler and hype: "This PR", "comprehensive", "robust", "seamless", impact statements, emojis outside the required agent prefix.

## Edit

- When a pushed change alters something the description states, update the description with it.
- Keep the sections CI bots append below the template, from the first `<!-- ...:START -->` marker on. Bots do not add them again once removed.

## Example

```markdown
Swap on desktop preselected the best quote only for send assets that need no ERC-20 approval. For ERC-20 send assets the form stayed on CEX even when a DEX quote was first.

Drop the `requiresErc20Approval` gate in `useExchangeQuotes`, so the first quote is preselected for every send asset.
```
