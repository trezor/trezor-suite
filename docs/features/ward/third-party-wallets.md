# Third-party wallets

**Summary.** Other wallets can store their own data in WARD. None of them ever holds the Evolu node,
the WARD owner secret or the wardd token. The device checks everything, and every write is confirmed
on its screen.

```mermaid
flowchart LR
    Trezor["Trezor"]
    subgraph Suite["Trezor Suite"]
        Connect["Connect<br/>ward permission"]
        Wardd["wardd"]
    end
    Web["Web wallet<br/>(Connect popup)"]
    Mobile["Mobile wallet<br/>(connect-mobile deep link)"]
    NodeApp["Native app<br/>embedding Connect"]
    HWI["HWI / Liana<br/>+ WARD adapter"]

    Web -->|"ward* call"| Connect
    Mobile -->|"ward* call"| Connect
    Trezor <--> Connect
    Connect <-->|"wardProvider"| Wardd
    NodeApp <-->|"own wardProvider:<br/>socket + token"| Wardd
    HWI <-->|"adapter:<br/>socket + token"| Wardd
    Trezor <--> NodeApp
    Trezor <--> HWI
```

## Wallets that call through Suite

Web wallets use the Connect popup, which Suite hosts. Mobile wallets use `@trezor/connect-mobile`
(see [Android and iPhone](./mobile.md)). Suite runs the call with its own wardd, and returns the
result.

- **Who can call.** Only a caller whose origin names a domain: a web page with an `https` origin, a
  deep link with an `https` callback, or a page calling Suite desktop. WalletConnect dapps declare
  their own URL, and MCP clients have none, so neither can use WARD.
- **Permission.** The WARD entry methods need a `ward` permission. The consent screen names the app,
  and the user can let Suite remember it, as for any other permission.
- **Methods.** Third parties may call `wardGetEntry`, `wardSetEntry`, `wardSetPointer`,
  `wardQueueSetEntry`, `wardQueueGetEntry`, `wardQueueDeleteEntry` and `wardFlushQueue`.
  `wardFlushQueue` must name the entry, because an unnamed flush publishes whatever is queued
  next. `wardResetApp` and the relay methods are for Suite only.
- **Sync.** Suite runs the sync and the flush around the call. The third party sees only the
  outcome.
- **What comes back.** `wardGetEntry` shows the value on the device and returns no value.
  `wardQueueGetEntry` returns the app's own entry in plaintext, after the user confirms on the
  device.

```mermaid
sequenceDiagram
    participant W as Web wallet
    participant H as Suite (popup host)
    participant T as Trezor
    participant D as wardd

    W->>H: wardSetEntry(id, value)
    H->>H: ward permission?
    H-->>W: consent screen (first use)
    H->>T: sync, then WardSetEntry
    T->>H: WardEntryRequest
    H->>D: serveEntry (wardProvider)
    D-->>H: leaf + proof
    H->>T: WardEntryAck
    T-->>H: confirmed on screen, leaf
    H->>D: store, then publish
    H-->>W: outcome
```

## Native apps that embed Connect

An app that runs Connect itself (Node, Electron) registers its own `wardProvider` at init. It either
pairs with Suite desktop's wardd using the pairing token, or runs its own wardd. It keeps its own
device session.

## Wallets outside Connect

HWI and Liana use the WARD adapter (a Rust or Python client) on Suite desktop's socket. The adapter
lends the wallet's own device session to wardd, and forwards only allow-listed WARD messages. A user
without Suite desktop needs a standalone wardd.

## ToDo: Residual risks

- On desktop, any program of the same user that holds the pairing token can drive wardd.

**Integrity: OK.** Every write is confirmed on the device, so such a program cannot change an entry
without the user seeing it.

**Confidentiality: explore mitigations.**

- A program holding the pairing token can read wardd's encrypted records, and see which entries are
  looked up.
- Candidate: give each paired app its own token.

Back to [WARD in Trezor Suite](../ward.md).
