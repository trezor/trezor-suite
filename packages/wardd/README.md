# @trezor/wardd

The local WARD service. Wallet integrations (Connect in a native app, HWI, BHWI, async-hwi) reach
it over a local socket to keep a wallet's WARD store: wardd serves the device the entries and proofs
it asks for and stores what the device writes. The contract it keeps is ward-core's
[`relay.md`](../ward-core/relay.md).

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
