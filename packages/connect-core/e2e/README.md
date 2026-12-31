# @trezor/connect tests

## Node test

Testing `@trezor/connect` npm package in Node.js environment.

```
./docker/docker-connect-test.sh
```

you may use the following params:

```
-f <semver string such as 2.5.2>
-p <pattern to match tests files>
-i <in case -p methods, use -i to filter one connect method, such as -i binanceGetAddress>
```

## Browser test

Testing `@trezor/connect` in a browser environment using Vitest with Playwright.

For local changes to take effect build connect-iframe or connect-web depending where they were made and restart test.

```
TESTS_PATTERN="init" yarn workspace @trezor/connect-core test:e2e:web
```

## WARD (firmware branch)

WARD is not part of any released firmware — it lives in a `trezor-firmware` branch — and its
multi-session THP parts need the **T3W1** model. So the WARD arc
([`tests/device/ward.test.ts`](./tests/device/ward.test.ts)) is opt-in: it only runs when the
emulator is started **from a firmware branch** on T3W1, and skips on every other matrix. WARD's
messages are experimental, so its setup enables the device's experimental features
(`settings: { experimental_features: true }`), as the other experimental fixtures do.

`trezor-user-env` builds the emulator from the branch you name (`-b`, wired through
`TESTS_FIRMWARE_BRANCH` → `emulator-start-from-branch`). The WARD firmware lives on the
[`petrsusil/ward-draft`](https://github.com/trezor/trezor-firmware/tree/petrsusil/ward-draft) branch
of `trezor-firmware`. Run the offline queue arc locally with:

```
./docker/docker-connect-test.sh node -b petrsusil/ward-draft -m T3W1 -p ward
```

or directly against a running `trezor-user-env`:

```
TESTS_FIRMWARE_BRANCH=petrsusil/ward-draft \
TESTS_FIRMWARE_MODEL=T3W1 \
TESTS_PATTERN=ward \
yarn workspace @trezor/connect-core test:e2e:node
```

In CI, dispatch the **`[Test] connect custom e2e setup`** workflow with
`deviceModel=T3W1`, `deviceBranch=petrsusil/ward-draft`, `groups=ward`.

This covers the OFFLINE queue methods (`wardQueueSetEntry` / `wardQueueGetEntry` /
`wardQueueDeleteEntry` / `wardResetApp`) end to end against real firmware. The ONLINE
reads/writes/flushes (`wardGetEntry` / `wardSetEntry` / `wardFlushQueue`) need a `wardd` replica and
are covered by [`packages/connect-cli/e2e/ward-queue.sh`](../../connect-cli/e2e/ward-queue.sh).

## Referenced transactions

Bitcoin-like coins `signTransaction` method requires additional data about transactions referenced from used inputs. `@trezor/connect` doesn't fetch them from the backend, so the caller must provide them via the `refTxs` (or `account.transactions`) param. [see docs](https://connect.trezor.io/10/methods/bitcoin/signTransaction/)

Test fixtures provide them via the [getRefTxs](./__fixtures__/refTxs.ts) helper, which loads them from the `./__fixtures__/refTxs` directory, stored in the same structure as in [trezor-firmware](https://github.com/trezor/trezor-firmware/tree/main/tests/txcache) repository.

Missing tx json? use [this tool](./__fixtures__/refTxs/gen-reftx.ts) to generate it.
