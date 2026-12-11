# The local WARD service

wardd runs separately from Suite desktop on the machine connected to the Trezor. It stores encrypted
changes in its local Evolu database, which Evolu synchronizes between hosts, and rebuilds the wallet
tree from the records its host has received to serve proofs. Wallet integrations reach
it through the [WARD relay](../ward-core/relay.md).

```sh
yarn workspace @trezor/wardd start --data-dir ~/.trezor-ward
```

See `src/cli.ts` for the options.

## Who can reach it

Two gates keep everyone else out:

- The socket is a unix domain socket in a directory only the user can enter (a named pipe on
  Windows), so no web page can reach it and no other user's process can connect.
- Every client must prove the installation's pairing token (`hello`, then `auth`) before anything
  else, which keeps out the user's own processes that were not paired. wardd proves the token first,
  so a client never reveals anything to an impostor holding the socket while wardd is down.

The data directory holds the token and a lock that keeps a second wardd off it. wardd refuses a data
directory, token file or socket directory that other users can open.

## Conversations

A call is one conversation with the device, relayed through the client: wardd sends device messages
under the call's id and waits for each reply, with a deadline per reply and per conversation.
`openStore` without a wallet asks the device for its own (`WardSync`).

Each wallet has one store, opened per WARD credential, and its calls run one at a time, so a write
always lands on the head it was read at.

## Publication

With a manager, wardd stores the encrypted change and submits it for acceptance. Saving the
manager's receipt is a separate step that can fail after the change lands. A client relaying the
device can request an immediate sync to verify the accepted head. A missing receipt can limit later
recovery.

In the manager-free MVP, wardd verifies the wallet's publication signature and stores the change.
Concurrent writers can produce different valid histories.

## Storage on Suite Sync

The production Suite Sync relay admits an Evolu owner only while the Quota Manager holds storage for
it, and refuses writes beyond that storage. wardd's records live under a WARD owner of their own,
derived from the wallet's Evolu node, so that owner needs storage too. Whoever holds the device's
delegated Suite Sync key funds it from the device's quota, with the same signed request Suite uses
for its own owner. wardd never holds that key.

wardd reports in its status whether its records reach other hosts. When they do not, it says why
(no storage, storage used up, relay unreachable), how many local records wait, and how many bytes
the owner needs. A refused write is never a failed write: the record stays stored here and is
published, and the waiting records go out once the owner has storage again. wardd synchronizes an
owner only after the Quota Manager reports storage for it, and resynchronizes when the storage
grows.

## Deployment

wardd can use a local development manager or contact a separate manager. Debug devices and emulators
trust the development key. Release devices currently reject manager attestations. After a manager
restore, a compatible wallet-channel client can coordinate recovery with a Trezor that remembers a
later head. WARD's messages are experimental: the Trezor needs experimental features enabled, which
wardd never does on its own.

See the [operations guide](OPERATIONS.md) for configuration.

## Embedding

An application can run wardd in its own process instead of the CLI: `Wardd.create` with an
`openBackend` that opens each wallet's store where the application keeps it, then `startServer`.
It stops in the CLI's order: the server, then `wardd.close()`, which closes every store
`openBackend` opened, then the data directory's lock. `prepareDataDir` and `lockDataDir` guard the
data directory as the CLI does. The package index loads neither Evolu nor SQLite nor `ws`; the
CLI's Evolu stores come from `src/evoluBackend.ts` (`evoluStores`).
