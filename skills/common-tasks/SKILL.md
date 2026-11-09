---
name: common-tasks
description: 'Use for Trezor Suite dependency changes, package scaffolding or submodule updates. Covers Yarn commands and related Nix pins.'
---

# Common Tasks

## Managing npm dependencies via yarn

Prefer existing dependencies. Add a new npm dependency only when no suitable dependency is already available in the repo.

```bash
yarn workspace @trezor/package-name add dependency-name
```

After adding or updating a dependency, run:

```bash
yarn dedupe
yarn requirements:verify
```

Review all changes made by `yarn dedupe` before keeping them.
Do not bypass `.yarnrc.yml` `npmMinimalAgeGate`.
If a blocked version is required to fix a bug, add a targeted exception to `npmPreapprovedPackages`.

Keep Nix pins in sync in the same PR:

- `react-native` or `expo`: `.nix/android.nix` must include `compileSdk`, `buildTools` and `ndkVersion` from `node_modules/react-native/gradle/libs.versions.toml`.
- `electron` or `.nvmrc`: `flake.nix` and `shell.nix`.
- `@playwright/test`: `playwright-web-flake` in `flake.nix`.

## Monorepo Package Management

```bash
yarn generate-package      # Create new package
yarn update-submodules     # Update trezor-common submodule (see git-and-commit-guidelines)
```
