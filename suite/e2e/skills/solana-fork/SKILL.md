---
name: solana-fork
description: Running Suite E2E tests against a local Surfpool fork of Solana mainnet (the `surfpool` fixture), funding SOL and SPL tokens, moving time, and inspecting the fork. Use when a Solana test needs transactions to really execute, or when exploring or debugging Solana flows against a fork.
---

# Solana Mainnet Fork (Surfpool) in Suite E2E Tests

> **When to use**: A Solana test whose correctness depends on transactions really executing (sends that must land, token transfers, staking), or when exploring or debugging such a flow.
> **Prerequisites**: [fixtures](../fixtures/SKILL.md), [retries](../retries/SKILL.md), [tagging](../tagging/SKILL.md). The EVM counterpart is [forked-chain](../forked-chain/SKILL.md).

The `surfpool` fixture (`support/surfpool.ts`) starts a fresh [Surfpool](https://github.com/solana-foundation/surfpool) fork of Solana mainnet for each test, and Suite connects to it as a custom `solana` backend. Accounts and programs are read from mainnet the first time they are touched, so signed transactions run against real mainnet programs and the test can assert on chain as well as in the UI.

## Setup

```typescript
test.use({ deviceSetup: { mnemonic: FRESH_MNEMONIC } });

test.beforeEach(async ({ page, surfpool, onboardingPage, settingsPage, walletPage }) => {
    // Before discovery, so Suite finds the account.
    await surfpool.setBalance(OWNER_ADDRESS, 1_000_000_000n); // 1 SOL
    await surfpool.setTokenBalance(OWNER_ADDRESS, USDC_MINT, 1_000_000n); // 1 USDC
    await page.clock.install();
    await onboardingPage.completeOnboarding();
    await settingsPage.changeNetworks({ enableNetworks: [surfpool.networkToEnable] });
    await walletPage.openAccount({ symbol: asNetworkSymbol('sol') });
});
```

`surfpoolFork` options: `forkUrl` (defaults to `SURFPOOL_FORK_URL`, then to the public mainnet RPC) and `slotTimeMs` (default `400`, as on mainnet).

How Suite's `solana` worker sees the fork:

- On connect the worker compares the genesis hash with mainnet's and takes any other value for devnet (`dsol`). The fork reports the upstream's hash, and the fixture refuses to start when it is not mainnet's, so fork only mainnet.
- An account counts as used when it has a SOL balance, a token account or a signature, so `setBalance` before discovery is enough. Unlike the EVM backend, tokens are read from the token accounts themselves (`getTokenAccountsByOwner`), so `setTokenBalance` is visible to Suite without a transfer.
- `setBalance` and `setTokenBalance` write state directly: no transaction, so nothing appears in the account's history. `airdrop` sends a real transaction when the test needs an incoming entry in history.
- History is `getSignaturesForAddress`: Surfpool answers with transactions executed on the fork first, then the address's mainnet history before the fork. A fresh seed keeps the mainnet part empty.
- Suite derives the WebSocket URL from the backend URL on the same port, while Surfpool serves WebSocket on its own port. `surfpool.url` is a small proxy that serves both on one port; always connect Suite through `networkToEnable`.
- Suite sends through Trezor's MEV relay only on its default backend; a custom backend, such as the fork, gets the transaction directly.

## Core Rules

MUST: Request `surfpool` as a fixture, configured with `test.use({ surfpoolFork })` when needed. Never construct `SurfpoolFork` in a test.
MUST: Connect Suite with `surfpool.networkToEnable`. Do not build the backend object by hand.
MUST: Start from a clean address: a mnemonic generated for the test (comment why, as in `tests/wallet/send-sol-surfpool.test.ts`). Shared seeds carry real mainnet balances, tokens, stake accounts and history into the fork. When a shared seed is unavoidable, assert deltas, not absolute values.
MUST: Fund SOL and tokens before `changeNetworks`. Later changes reach Suite only through its account subscription; wait for them with an explicit timeout.
MUST: Assert outcomes on chain (`expect.poll(() => surfpool.getBalance(...))`, `surfpool.getTransaction(signature)`) **and** in Suite.
MUST: Read chain-dependent values (fees, rent, blockhash-dependent amounts) from Suite or from the fork at runtime, e.g. the fee from `transaction.meta.fee`.
MUST: Keep third-party HTTP APIs mocked with `page.route` where the flow needs them (staking metadata). That makes the test `@webOnly`. Programs are never mocked.
MUST_NOT: Hardcode slots, epochs, blockhashes or fees.
MUST_NOT: Use `waitForTimeout` to wait for a confirmation.

## Confirmations

The fork produces a slot every `slotTimeMs`, so a transaction is confirmed within a second, but Suite waits for `finalized` before it reports a send: 31 blocks later, about 13 s at the default 400 ms slots. Give the tx-sent toast that long (`verifyTxSentToast({ ..., timeout: 30_000 })`); the default 5 s expect timeout fails although the transaction is on chain. Do not shorten `slotTimeMs` to speed this up: the blockhash expires after 150 blocks, which must outlast signing on the device.

Afterwards Suite notices through its account subscription and its own polling; fast-forward the page clock until the UI catches up, as `toastSection.openTxSentDetailsAndWaitForConfirmation()` does.

## Helpers

```typescript
await surfpool.setBalance(address, lamports); // direct write, no history entry
await surfpool.airdrop(address, lamports); // real transaction, listed in history; resolves once confirmed
await surfpool.setTokenBalance(owner, mint, amount); // creates the associated token account if needed
await surfpool.setTokenBalance(owner, mint, amount, TOKEN_2022_PROGRAM); // Token-2022 mints
const lamports = await surfpool.getBalance(address);
const units = await surfpool.getTokenBalance(owner, mint);
const signatures = await surfpool.getSignaturesForAddress(address);
const transaction = await surfpool.getTransaction(signature); // jsonParsed
await surfpool.timeTravel({ absoluteEpoch: epoch }); // stake activation, rewards; or absoluteSlot, absoluteTimestamp
```

## Determinism and limits

- The fork reads accounts from the latest mainnet state when they are first touched; there is no pinned slot.
- The default upstream is the public mainnet RPC, which rate-limits. `SURFPOOL_FORK_URL` points a run at a dedicated endpoint.
- Only `sol` can be forked: see the genesis hash above.
- CI installs a pinned Surfpool release in `.github/workflows/template-suite-run-e2e.yml`. Locally, install it with `curl -sL https://run.surfpool.run/ | bash` (or Homebrew), or point `SURFPOOL_BIN` at the binary. Each fork binds four free local ports (RPC, WebSocket, the Studio server Surfpool starts even with `--no-studio`, and the proxy) and no fixed one, so parallel workers do not collide.

## Exploring a fork by hand

To click through a flow in Suite against the fork, write a throwaway test that requests `surfpool`, funds the account and calls `await page.pause()`; the fixture handles the ports and the proxy. To inspect a fork from a shell, start one with `surfpool start --rpc-url https://api.mainnet-beta.solana.com --no-tui --no-studio` and call its JSON-RPC on port 8899:

```bash
curl -s http://127.0.0.1:8899 -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"surfnet_setAccount","params":["<address>",{"lamports":1000000000}]}'
curl -s http://127.0.0.1:8899 -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"getBalance","params":["<address>"]}'
```

## Anti-Patterns

❌ Connecting Suite to Surfpool's own RPC port. Suite opens its subscriptions on the same port and never gets a WebSocket. Use `surfpool.networkToEnable`.

❌ Expecting a history entry for funds written with `setBalance` or `setTokenBalance`. Use `airdrop` for an incoming SOL transaction.

❌ Asserting the absolute balance of a shared test seed. Mainnet state leaks in:

```typescript
await expect(surfpool.getBalance(MNEMONIC_ALL_ADDRESS)).resolves.toBe(900_000_000n);
```
