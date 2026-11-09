---
name: page-objects
description: 'Use when creating, extending, refactoring or reviewing Suite E2E page objects, or building locators or actions for test scenarios. Covers naming suffixes, locator initialization, @step and keeping secrets out of traces.'
---

# Page Objects: Structure and Patterns

> **When to use**: When building locators or actions for test scenarios. Page objects organize UI interactions into reusable, maintainable classes—avoid scattering `page.getByTestId()` calls throughout tests.
> **Prerequisites**: [fixtures](../fixtures/SKILL.md) for fixture dependency injection patterns.

## Naming Suffixes (Critical)

Use clear suffixes to indicate page object type:

- **`Page`** — Entire page view (DashboardPage, WalletPage, SettingsPage, TradingPage)
- **`Section`** — Part of a page (AnalyticsSection, FeeSection, StakingSection)
- **`Modal`** — Dialog/overlay (ConnectPermissionsModal, TradingConfirmationModal)
- **`Panel`** — Side drawer (GuidePanel)
- **`Prompt`** — Device/system interaction (DevicePrompt)
- **`Input`** — Form component (TrezorInput)

**Wrong**: `UserActions`, `PageHelper`, `Utils` — these obscure intent and break discoverability.

---

## Locator Initialization

Initialize concrete `readonly` locators in the constructor to avoid TS2729 (`page` used before
initialization). Parameterized locator functions can remain fields; they read `page` when called.

```typescript
export class HomeAssetsSection {
    readonly table: Locator;

    constructor(private readonly page: Page) {
        this.table = page.getByTestId('@dashboard/home-asset-table');
    }
}
```

Playwright does not type-check, so a passing test run does not catch TS2729: run
`yarn nx run @trezor/suite-e2e:type-check` before finishing.

---

## Anti-Patterns

❌ **Dynamic locators created inside methods** — declare as parameterized `readonly` property instead.
❌ **Passing `page` or page objects as method arguments** — they are constructor dependencies.
❌ **Methods that do multiple unrelated things.**
❌ **Public methods without `@step()`.**
❌ **A secret in anything Playwright records.** `fill()`, `type()`, `page.evaluate()` arguments, step titles and DOM snapshots all land in the trace that CI uploads. A method that receives a secret (wallet passphrase, private mnemonic) hides its arguments from the step title with `@step({ hideParams: true })`. `process.env.*PASSPHRASE*` goes only to `dashboardPage.addHiddenWallet()`, which enters it on the device; `entry: 'suite'` is for throwaway passphrases. Enforced by `local-rules/restrict-secret-passphrase-usage`.

---

Create a new page object when:

- [ ] 5+ related locators or methods exist
- [ ] Methods reference each other repeatedly
- [ ] Can be reused across multiple test files
- [ ] Has clear responsibility (single concern)
- [ ] Is semantically distinct (DashboardPage ≠ SettingsPage)

**Merge with existing object when**:

- Only 1-2 related actions
- Part of larger workflow (Settings → DebugTab)
- Utility functions with no locators

---
