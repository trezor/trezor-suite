## Instruction scope and skills

Before editing a file, read every `AGENTS.md` on its path from the repository root down; the nearest
one wins on conflict. An `AGENTS.md` wins over a conflicting skill.

Read before a matching task:

- TypeScript: [Syntax](skills/basic-syntax/SKILL.md), [TypeScript](skills/typescript/SKILL.md),
  [Naming](skills/naming/SKILL.md), [Imports](skills/import-export/SKILL.md),
  [Defensive programming](skills/defensive-programming/SKILL.md), [Comments](skills/comments/SKILL.md).
- React/UI: [Components](skills/components/SKILL.md).
- Performance: [loops, sorts and reduces over collections](skills/performance-complexity/SKILL.md),
  [memoization and hook dependencies](skills/performance-react-hooks/SKILL.md),
  [layout measurement and animation](skills/performance-dom/SKILL.md),
  [deferring background work](skills/performance-scheduling/SKILL.md),
  [lazy loading](skills/performance-code-splitting/SKILL.md).
- State/services: [Redux](skills/redux/SKILL.md),
  [Dependency injection](skills/dependency-injection/SKILL.md) where the package uses DI.
- Tests: [Test conventions](skills/tests/SKILL.md).
- Setup/verification: [Development commands](skills/development-commands/SKILL.md),
  [Troubleshooting](skills/common-issues/SKILL.md).
- Packages/dependencies: [Packages](skills/packages/SKILL.md), [Common tasks](skills/common-tasks/SKILL.md),
  [Publishing metadata](skills/publish-config/SKILL.md), [Project structure](skills/project-structure/SKILL.md).
- Connect releases: [Connect release changelog](skills/connect-release-changelog/SKILL.md).
- Persistence/browser APIs: [IDB migrations](skills/idb-migrations/SKILL.md),
  [Security headers](skills/security-headers/SKILL.md). Security headers also apply to code using
  eval, WebAssembly, iframes, popups or `navigator` APIs, and to editing, deploying or monitoring
  the headers (CSP violations in Sentry).
- Analytics/Sentry reporting: [Analytics and Sentry privacy](skills/analytics-and-sentry-privacy/SKILL.md).
- Commits: [Git conventions](skills/git-and-commit-guidelines/SKILL.md).
- Protobuf definitions, the redaction policy and logging device messages:
  [Protobuf redaction](skills/protobuf-redaction/SKILL.md).
- GitHub PRs and issues: agents MUST NEVER approve or merge a pull request or merge request on any
  platform, including by pushing a merged result to its target branch; a human does that. Any other
  write action (creating a PR or issue, review, comment, description) needs an explicit user task
  and follows the mandatory [write rules](skills/github-write-actions/SKILL.md).
  Pull requests (create, review): [Pull requests](skills/pull-requests/SKILL.md).
  Issues: [GitHub issues](skills/github-issues/SKILL.md).
  Style proposals: [Contribution guide](skills/skills-and-code-style-contribution/SKILL.md).

## Architecture and code map

Package names do not follow paths: read them from each workspace's `package.json`.

Code is **app** when it chooses and wires implementations into one application, and **lego** when
another feature, network module or application could reuse it by supplying its dependencies.
Dependencies stay acyclic and point from app to lego. Packages in `@suite-app/*` and
`@suite-native-app/*` are imported only from their own scope; a `module-*` section only by its
application's `app` and entry points, so code two sections share is lego. Before creating a package
or moving code to another package, read [ADR 001](docs/adr/001-separate-app-and-lego-code.md).

- `packages/` (`@trezor/*`): reusable libraries.
- `suite-common/` (`@suite-common/*`): lego shared by desktop/web and mobile.
- `suite/` (`@suite/*`): desktop/web lego, plus app code awaiting migration to `suite-app/`.
- `suite-app/` (`@suite-app/*`): desktop/web app. `web-app` and `desktop-app-renderer` are the entry
  points; `app` holds the wiring both share (store, composition root, router, layouts).
- `suite-native/` (`@suite-native/*`): mobile lego, plus app code awaiting migration to
  `suite-native-app/`.
- `suite-native-app/` (`@suite-native-app/*`): mobile app; `app` is the Expo entry point.
- `networks/` (`@trezor/network-*`): layout in [networks/README.md](networks/README.md).
- `packages/suite` (`@trezor/suite`): app code despite its path: the older web/desktop views,
  components and state that `suite-app/app` builds on, awaiting migration.

Code that both desktop/web and mobile need goes to `network-<family>-suite-common` when it is about
one network, to `packages/` when it imports no Suite package, and to `suite-common/` otherwise.
Desktop/web and mobile packages never import each other.

## Setup and commands

Run commands from the repository root unless stated otherwise.
An install with `yarn --mode=skip-build`, as CI validation uses, is enough only for lint and typecheck;
running the app, E2E or tests that load native modules requires a full install.

- Web/desktop development: follow `README.md`.
- Mobile development: follow `suite-native-app/app/README.md`.
- Web/desktop E2E: follow `suite/e2e/docs/e2e-playwright-suite.md`.
- Workspace `test:unit` and `type-check` scripts bypass Nx prerequisites: on a fresh checkout run
  `yarn workspace @suite-common/message-system build:lib` first.

Root `test:unit`, `type-check`, `lint:js`, `lint:styles` and `build:libs:verify` run `nx affected`
against `origin/develop`. A run that selects zero projects verified nothing: run the targets
explicitly, e.g. `yarn nx run <package-name>:<target>`, including dependents when a shared contract
changed.

## Verification and completion

Typechecks are slow even per package: for isolated changes rely on focused tests, and IDE diagnostics
when available; run the package typecheck at most once near final validation, only for integration
risk or on request, and warn first. Run affected or repo-wide typechecks, including the CI type-check
gate, only on request. The default lint run skips the type-aware rules that CI enforces: before
finishing, lint the changed packages with `ESLINT_RULE_SET=all`.
Documentation-only edits need only `yarn format:verify`,
`yarn requirements:verify --only=docs-summary-exhaustive` and working relative links, not application
builds or tests.

Complete relevant project gates from `.github/workflows/check-code-validation.yml`. Package/dependency
changes also require `yarn requirements:verify`, `yarn verify-project-references`,
`yarn check-workspace-resolutions`, `yarn dedupe --check` and `yarn depcheck`.

After checks pass, repeat or broaden them only for subsequent edits, failures or unresolved risks.
Do not describe inspected commands as executed or untested behavior as verified.

## Confidential data

Account and device confidential data stays on the device. Confidential: device id, label, state and
serial number, static session id, `session_id`; account descriptor, xpub and public key, addresses, UTXOs,
txids; exact balances, amounts and fees; labels and free-form user text; passphrase, seed, PIN, wipe code.
Passphrase, seed, PIN and wipe code have no exception anywhere.

Never send off the device, or log in committed code, error messages, response bodies, logs or whole objects
(account, device, form state, Connect responses) as they are: they can carry confidential data. Pick the
non-sensitive fields or lines. A temporary local debug log removed before committing is fine.
Not confidential, so keep it where it helps: network symbol, coingeckoId, derivation type, account type
and index, firmware version and revision, device model.

- Code: before it sends a value to any remote sink (analytics, Sentry, off-device logs, request URLs, any
  other endpoint), check what the value actually holds where it is sent, not what its name or type
  suggests. Search the whole repo for other places that send it out, not only the analytics folders.
  Data a wallet feature already sends to its own backend, such as an address to a blockchain backend, is
  not a leak. Analytics events and Sentry reports follow
  [Analytics and Sentry privacy](skills/analytics-and-sentry-privacy/SKILL.md).
- Your own output: the same data stays out of issues, PR descriptions, comments, commit messages and any
  external tool or service. Fixtures use public test wallets only, never data from a real wallet. The only
  exception is in [GitHub issues](skills/github-issues/SKILL.md): issue screenshots from public QA and
  dev wallets may show addresses, balances, txids and labels.
