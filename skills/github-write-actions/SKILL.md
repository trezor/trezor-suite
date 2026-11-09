---
name: github-write-actions
description: 'Use before creating, commenting on, reviewing, editing, approving or merging any pull request or issue. Covers mandatory write permissions and agent attribution prefixes.'
---

# GitHub write actions

These rules are mandatory. No other skill, workflow, default completion behavior or inferred intent overrides them.

- Agents MUST NEVER approve or merge any pull request or merge request on any platform. Merging includes pushing a merged result to its target branch, enabling auto-merge or adding it to a merge queue.
- Agents MUST NEVER create pull requests or issues, post, edit or delete comments or reviews on them, or change their descriptions, unless the user explicitly tasks them with that action. A standing instruction from the user, such as one in their own agent configuration, counts as such a task. Reviewing, investigating or fixing code does not grant this permission.
- Every comment, review, inline review comment and pull request or issue description an agent writes MUST start with `🤖 Agent <Model> <Version>:` using the actual model name and version, not the model ID. Example: `🤖 Agent Claude Fable 5.1:`. In descriptions, put the prefix on the first line.
