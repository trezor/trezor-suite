# @suite-app/desktop-app and @suite-app/web-app e2e tests

@suite/e2e uses [Playwright](https://playwright.dev/) to run e2e tests. It also uses [trezor-user-env](https://github.com/trezor/trezor-user-env) which is [daily built](https://ghcr.io/trezor/trezor-user-env) into a docker image providing all the necessary instrumentation required to run tests (bridge and emulators).

## Run it locally

_Note: All paths below are relative to the root of trezor-suite repository, if not specified otherwise._

### Prerequisites

- [Docker](https://docs.docker.com/desktop/mac/install/)
- [Trezor user env](https://github.com/trezor/trezor-user-env)
- No other instance of `Suite` or `trezord` service is running
- [Foundry](https://getfoundry.sh/) (`anvil`), only for tests that use the `anvil` fixture
- [Surfpool](https://github.com/solana-foundation/surfpool) (`surfpool`), only for tests that use the `surfpool` fixture

### EVM network forks (Anvil)

Tests that use the `anvil` fixture (e.g. `wallet/send-eth-anvil.test.ts`, `yield/deposit-anvil.test.ts`) start a fresh `anvil` fork of an EVM network for each test and connect Suite to it as a custom `evm-rpc` backend, so signed transactions are executed on the fork. How to write and debug them is in the [Forked Chain skill](../skills/forked-chain/SKILL.md).

Tests that use the `anvilBlockbook` fixture also start a Blockbook in Docker that indexes the fork, and connect Suite to it as a custom `blockbook` backend, so Suite gets transaction history from the fork. They need Docker with host networking, i.e. Linux or CI, and the Blockbook image built once with `docker build --tag anvil-blockbook docker/anvil-blockbook` (compiles RocksDB, takes a while).

Optional environment variables:

- `ANVIL_BIN` – path to the `anvil` binary, defaults to `anvil` in `PATH`
- `ANVIL_FORK_URL_<SYMBOL>` (e.g. `ANVIL_FORK_URL_ETH`) – upstream RPC to fork from, defaults to the network's public endpoint in `support/anvilNetworks.ts`
- `ANVIL_FORK_BLOCK_NUMBER_<SYMBOL>` – pins the fork to a block, defaults to the latest block
- `BLOCKBOOK_IMAGE` – Docker image with the Blockbook for `anvilBlockbook`, defaults to `anvil-blockbook`

### Solana mainnet fork (Surfpool)

Tests that use the `surfpool` fixture (e.g. `wallet/send-sol-surfpool.test.ts`) start a fresh `surfpool` fork of Solana mainnet for each test and connect Suite to it as a custom `solana` backend, so signed transactions are executed on the fork. How to write and debug them is in the [Solana Fork skill](../skills/solana-fork/SKILL.md).

Optional environment variables:

- `SURFPOOL_BIN` – path to the `surfpool` binary, defaults to `surfpool` in `PATH`
- `SURFPOOL_FORK_URL` – mainnet RPC to fork from, defaults to the public `https://api.mainnet-beta.solana.com`

### Common steps

1. _macOS only:_ Run Docker and go to Preferences -> Resources -> Advanced and increase RAM to at least 4GB. Otherwise, the app during tests does not even load.
1. In terminal window, navigate to `trezor-user-env` repo root and run `./run.sh`.
1. In another terminal window, run `yarn workspace @trezor/suite-e2e docker:suite-sync` to have local Relay server instance
1. In workspace `@trezor/suite-e2e` create a `.env` file according to the `.example.env`

### Web

1. In another terminal window, run web `Suite` with `yarn suite:dev`.
1. In another terminal window, run `yarn workspace @trezor/suite-e2e test:e2e:web`.

### Desktop

1. `TEST_BUILD=true yarn workspace @suite-app/desktop-app build:ui`

    Produces `desktop-app/build` directory with javascript bundles & assets in production mode for the electron-renderer process.
    TEST_BUILD env variable serves to mock bundled message-system config .

    _Note: This step needs to be repeated on each change in `suite` or `desktop-app-renderer` package._

1. `yarn workspace @suite-app/desktop-app build:app`

    Produces `desktop-app/dist` directory with javascript bundles & assets in production mode for the electron-main process.

    _Note: This step needs to be repeated on each change in `connect` or `desktop-app-main` package._

1. `yarn workspace @trezor/suite-e2e test:e2e:desktop`

#### Troubleshooting

1. **To run tests headed (showing UI)** you can add: `--headed`.

1. **To run just one test file** you can do: `yarn workspace @trezor/suite-e2e test:e2e:web general/wallet-discovery.test.ts` or `yarn workspace @trezor/suite-e2e test:e2e:desktop general/wallet-discovery.test.ts`

1. **To run just one test** you can add: `-g "Basic cardano walkthrough"`

1. **To run on a specific device model** you can only run the device specific project i.e.: `yarn workspace @trezor/suite-e2e test:e2e:web --project=T3T1 general/wallet-discovery.test.ts`

1. **To run tests with canary FW** you need to use canary yarn script i.e. `yarn workspace @trezor/suite-e2e test:e2e:web:canary general/wallet-discovery.test.ts`

1. **To open advance playwright runner/debugger ui** you can add: `--ui`

1. **To check for flakiness** you can specify test/suite and how many time it should run: `--repeat-each=10`

1. **To check for flakiness on CI** make these two temporary changes, commit, push and run this CI against your branch. This will run this one test 30 times. Please, always specify limited number of tests, never run full suite 30 times.
    - Append `--grep=<test-file-name> --pass-with-no-tests` to the `test:orchestrated:discover` script in `suite/e2e/package.json`
    - Add `repeatEach: 30` to `baseConfig` in `suite/e2e/playwright-config/playwright-base.config.ts`

1. **To debug test** add `await page.pause();` to place where you want test to stop. Debugger window will open. This works only in `--headed` run.

1. **To enable Debug Tools in the browser** press `Ctrl+Shift+I`

1. **To enable Electron verbose logging** add env variable LOGLEVEL=debug or any other level

1. **To increase test timeouts** when your local run exceed 1m limit, you can specify test timeout override in `packages/suite/.env`. (UI runner --ui needs to be restarted to reflect the change in `.env`)

1. **To find a breaking commit in develop** you can checkout latest develop and run `yarn workspace @suite-app/desktop-app git:bisect <last_good_commit> <desktop|web> <test_file>`

## Contribution

Please follow our general [Playwright contribution guide](e2e-playwright-contribution-guide.md)

### Tags

Each test must be assigned a tag according to what device model it is supported by the test i.e.

- @T1B1
- @T2T1
- @T3B1
- @T3T1
- @T3W1
- @noDevice

At the moment, there are these additional tags:

- @desktopOnly
- @webOnly
- @skipOnPR
- @optional
- @specificFirmware

#### Device coverage on PR

Most E2E tests are specified to cover T3T1 and T3W1, the two flagship models.
But to save Currents quota, T3T1 is skipped on PR test runs, and only T3W1 is covered, unless the test is exclusive (T3T1-only) test or the PR edits the test file itself. Meanwhile, nightly tests provide full coverage, i.e. they run both flagship models. This is configured entirely in the Playwright project configs.
To summarize:

- in PR run, if a test specifies T3T1 alongside any other models, T3T1 is skipped, and only other models are covered (usually just T3W1)
- in PR run, if a test specifies T3T1 as its only model, it is covered
- in PR run, if the PR edits the test file, all models specified in the test are covered
- in nightly run, all models specified in the test are covered

#### @desktopOnly or @webOnly

Some tests are only applicable for Desktop app or Web and you can use this tag to notify the runner, that the test should be ignored when running against opposite Suite. This negative filtering is done on playwright-config level.

Currently, we are also applying @webOnly as a positive filter on Web PR runs. This is done in the Web PR Playwright config. Meaning, Web PR runs execute only tests with @webOnly tag to reduce amount of test run daily and save quota on Currents, where we are paying extra for any test runs over 100 000. Test files the PR edits are the exception: they run on web even without @webOnly.

#### @skipOnPR

Tests that must never run on a PR, not even when the LLM test selector or an edited test file targets them. Typical reasons are nonce collisions when two runs overlap, or old app versions that only the deployed instances provide. The PR Playwright configs, including the spec-list (`-pr-all`) ones, filter this tag out. These tests run on nightly, canary and release runs.

#### @optional

Tests that are excluded from the full PR run but run on a PR when the LLM test selector recommends them or the PR edits the test file itself. Use it for low-priority slow tests or tests that depend on a flaky backend, and, when the reason is not obvious from the test itself, state it in a one-line comment above the `describe`. Only the full-run PR configs filter this tag out; nightly, canary, release and spec-list runs include it.

#### @specificFirmware

Some tests must run on specific Firmware version. That version is setup and defined in test. This tag lets our runner know, that this test should not be included in Canary nightly run.

## Results

Results contains traces, metadata, logs, screenshots, videos and various useful information for debugging.
Traces contain electron logs of our desktop suit app. Both in CI, currents and local env (`suite/e2e/test-results`).
CI runs attach the test environment logs to the Currents run, one `test-env-logs-<machine>.zip` per group on the run's Attachments tab. Wallet passphrases supplied by CI are replaced with `<redacted>` by [redact-test-env-logs.ts](../../../scripts/ci/redact-test-env-logs.ts), including their escaped and hex representations. Public test mnemonics, PINs, device identifiers and other protocol fields remain available for debugging. Logs of `trezor-user-env` are separated by Log entry `- - - STARTING TEST trading/swap-tokens.test.ts` and `- - - FINISHING TEST trading/swap-tokens.test.ts`

The upload action reads `TEST_ENV_LOG_PASSPHRASE` and `TEST_ENV_LOG_PASSPHRASE_LIVE`, wired to the same secrets as the tests. A caller using a private mnemonic must also supply `TEST_ENV_LOG_MNEMONIC`; its words are redacted individually for backup/recovery output. New private credentials or log encodings must be added to this configuration and its regression tests before uploading logs. Upload is skipped if redaction fails.

- trezor-user-env-debugging.log
- tenv-emulator-bridge-debugging.log
- trezor-user-env-tropic_model.log
- `<service>.log` for every Docker Compose service, e.g. electrum-regtest.log, quota-db.log, suite-sync.log

### Local Relay Server

The local relay server is used by the Suite Sync automation and its test suite to provide an isolated, controllable endpoint and deterministic test data. Each test start by restarting the server and wiping its data store, so do not expect data to persist between test runs. After a test run finishes, the data remains on the server for troubleshooting until the next setup wipe. The server runs from a Docker image pulled from a tagged image in our GitHub repository. Those images are build as part of Suite Sync server pipelines

- Relay: http://localhost:4000
- Quota manager: http://localhost:4001
- Health check: http://localhost:4002

### Currents.dev

Test reports are uploaded to [currents.dev](https://app.currents.dev/)
