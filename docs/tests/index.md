# Tests

This chapter contains information about tests.

- [Suite Playwright E2E](../symlink/tests/e2e-playwright-suite.md)
- [Suite E2E in CI](../symlink/tests/e2e-ci.md)
- [Playwright contribution guide](../symlink/tests/e2e-playwright-contribution-guide.md)
- [GitHub Test Reporter](../symlink/tests/e2e-github-reporter.md)
- [regtest](./regtest.md)
- [automation tools](./automation-tools.md)
- [@suite-native/test-utils](./suite-native-test-utils.md)
- [Performance history](./perf-history.md)
- [@suite-common/test-utils](./suite-common-test-utils.md)

See also general [code-style-guide/tests](../symlink/code-style-guide/tests.md) for more information about writing tests in Trezor Suite.

## Selecting CI checks by scope

The [changed-scopes action](https://github.com/trezor/trezor-suite/blob/develop/.github/actions/changed-scopes/action.yml) is shared by
[code validation](https://github.com/trezor/trezor-suite/blob/develop/.github/workflows/check-code-validation.yml) and
[PR web/desktop E2E](https://github.com/trezor/trezor-suite/blob/develop/.github/workflows/test-suite-web-desktop-e2e-pr.yml).
It sorts changed files into three scopes:

- `rust`: Rust sources (`*.rs`) and Cargo manifests/lockfiles anywhere in the repository,
  plus the Bluetooth server's Dockerfile and build script.
  Runs **Rust checks**: `cargo fmt`, `cargo clippy` and `cargo test` in `packages/transport-bluetooth`.
  Adding another Rust project requires extending these checks.
- `docs`: Markdown files, `docs/**` and `.github/ISSUE_TEMPLATE/**`.
  Runs **Docs checks**: Prettier (`format:verify`) and the Markdown link check.
- `default`: everything else, except local development files
  that no CI job uses. Runs standard CI validation and the PR E2E builds and tests.

Mixed changes run every matching scope.
