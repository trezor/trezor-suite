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
- [Solana Fork](skills/solana-fork/SKILL.md) – Surfpool Solana mainnet forks: the `surfpool` fixture, funding SOL and SPL tokens, time travel, inspecting a fork. Mandatory when a test uses the `surfpool` fixture
