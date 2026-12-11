## Skills

**All skills are mandatory reading** before making changes.

Apart from [top-level AGENTS.md](../../AGENTS.md), the following skills are mandatory for **Suite E2E Testing**:

- [Assertions Strategy](skills/assertions/SKILL.md) – Translation validation, custom matchers, display assertions
- [Fixtures](skills/fixtures/SKILL.md) – Playwright fixture architecture, dependency injection, test scope
- [Locators Strategy](skills/locators/SKILL.md) – TestID convention, parameterization, strict naming rules
- [Page Objects](skills/page-objects/SKILL.md) – Page object structure, composition, @step decorators, naming
- [Await & Retry Strategy](skills/retries/SKILL.md) – Playwright auto-waiting, custom polling, Redux waits, flakiness prevention
- [Test Tagging](skills/tagging/SKILL.md) – Device models, platforms, execution scope, project filtering
- [Agentic Test Creation](skills/agentic-test-creation/SKILL.md) – Mandatory discovery-first workflow for writing new tests from user stories
- [Forked Chain](skills/forked-chain/SKILL.md) – Anvil EVM forks: the `anvil` fixture, funding, mining and time control, driving a fork by hand. Mandatory when a test uses the `anvil` fixture

## Exploring a running build

When writing a test needs something the code does not show (which test ids a screen renders, what state a flow
leaves behind), look at a running build through its automation tools: `suite.testIds`, `suite.find`, `suite.state`,
`suite.goto` and the rest. [docs/tests/automation-tools.md](../../docs/tests/automation-tools.md) lists them and how to
turn them on for web and desktop.
