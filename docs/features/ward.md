# WARD in Trezor Suite

**Summary.** Suite connects WARD to four parts:

- the **Trezor**, through Connect;
- a local **wardd** on each host, which stores the wallet's WARD data;
- **Evolu**, which copies that data between the user's hosts;
- the **WARD Manager**, which keeps changes in order.

The same design serves Suite desktop, Suite web, Suite mobile (Android and iPhone) and third-party
wallets.

## Overview

```mermaid
flowchart LR
    Trezor["Trezor"]

    subgraph Suite["Trezor Suite (desktop, web, Android, iPhone)"]
        UI["Suite UI"]
        Connect["Connect"]
        Prov["wardProvider<br/>socket + token / MessagePort /<br/>direct call"]
        Wardd["wardd<br/>trezor-ward (wasm or native)<br/>Evolu SQLite"]
    end

    subgraph Third["Third-party wallets"]
        Wallet["Web / mobile wallet<br/>(Connect popup, deep link)"]
        NodeApp["Native app<br/>embedding Connect"]
        HWI["HWI / Liana<br/>+ WARD adapter"]
    end

    subgraph Cloud["Suite Sync service"]
        Relay[("Evolu relay")]
        QM["Quota Manager"]
        WM["WARD Manager"]
    end

    Trezor <-->|"USB / BLE"| Connect
    Trezor <--> HWI
    UI --> Connect
    Wallet -->|"ward permission"| Connect
    Connect <-->|"pulls, conversations"| Prov
    Prov <-->|"wardd protocol:<br/>requests, device calls"| Wardd
    NodeApp <-->|"own wardProvider:<br/>socket + token (desktop)"| Wardd
    HWI <-->|"adapter: socket + token<br/>(desktop)"| Wardd

    Wardd <-->|"WARD owner records"| Relay
    Wardd -->|"HTTPS"| WM
    UI -.->|"fund WARD owner"| QM
    QM -.->|"admits funded owner"| Relay

    classDef provider fill:#fff3d6,stroke:#d08c00,stroke-width:2px
    class Prov provider
```

The platforms differ only in how each part is built:

|                     | Desktop (Electron)               | Web (browser)                | Android, iPhone                         |
| ------------------- | -------------------------------- | ---------------------------- | --------------------------------------- |
| Connect             | main process                     | in the page                  | in the app                              |
| `wardProvider`      | socket + pairing token           | `MessagePort`                | direct call                             |
| wardd               | bundled utility process          | Web Worker in Suite's origin | in-process                              |
| Trie                | `trezor-ward.wasm`               | `trezor-ward.wasm`           | native build of `trezor-ward`           |
| Store               | SQLite in the data dir           | SQLite-wasm in OPFS          | Evolu React Native SQLite               |
| Device link         | USB, BLE                         | WebUSB                       | USB or BLE (Android), BLE only (iPhone) |
| Serves outside apps | HWI, Liana, native apps (socket) | —                            | —                                       |
| Third-party entry   | Connect popup (core in Suite)    | Connect popup                | `connect-mobile` deep link              |

**Every wardd is a replica.** Each host keeps its own copy of the wallet's WARD data, and the copies
converge through the relay. Each host builds its own trie from its copy. The device checks everything
a replica gives it. A lost, stale or malicious replica can hold data back, but it cannot change what
the device accepts.

## Integration points

**Trezor and Connect.**

- Connect holds the device session: PIN, passphrase and prompts.
- During a call, the device asks for entries, proofs and chain links. Connect passes each request
  to a **`wardProvider` callback**, which the host app registers at `TrezorConnect.init()`.
- The provider is the only way into wardd. It answers those requests and starts the sync, flush and
  catch-up conversations.
- Connect forwards only allow-listed WARD messages to the device.
- A sync and the write that follows it share one device session.
- Without a provider, WARD reports _unavailable_, and the wallet still works.

**Desktop and browser.** Both run the same wardd code. Only the transport, the storage and the
one-writer lock differ:

- **Suite desktop** bundles wardd. wardd listens on a socket in a directory only the user can open,
  and requires a pairing token, so no web page can reach it. It also serves HWI and Liana.
- **Suite web** runs wardd as a Web Worker in its own origin, reached through a `MessagePort`. It
  takes a browser lock per wallet, and asks the browser to keep its storage.

**Android and iPhone.** Suite mobile runs wardd inside the app, with a native build of the trie and
Evolu's React Native SQLite. Third-party mobile wallets reach it by deep link through
`@trezor/connect-mobile`. See [Android and iPhone](./ward/mobile.md).

**The trie.** wardd uses the firmware's own crate, `rust/trezor-ward`, compiled to WebAssembly and
embedded in `ward-core`. The same module runs in Node and in the browser, and trezorlib uses it too.
Mobile uses a native build of the same crate. So the host and the device build and check the same
tree with the same code.

**Third-party wallets.**

- Web and mobile wallets call WARD through Suite. They need a `ward` permission, which the user grants
  per origin.
- Native apps that embed Connect register their own provider.
- HWI and Liana use the WARD adapter on the desktop socket.
- None of them holds the Evolu node, the owner secret or the wardd token.

See [Third-party wallets](./ward/third-party-wallets.md).

**Evolu.** Each wallet has one WARD owner, derived from the wallet's Evolu node and kept apart from
Suite's own data. wardd only ever adds records, and Suite pays for the owner's storage through the
Quota Manager. See [WARD on Evolu](./ward/evolu.md).

**WARD Manager.** Only wardd talks to the Manager, over HTTPS to the Suite Sync service. The MVP
ships without a Manager. See [WARD Manager](./ward/ward-manager.md).

**Publishing a write.** wardd uploads a change to the relay before it asks the Manager to move the
head, and the Trezor keeps each change until it lands. See
[the two-step commit](./ward/publication-consistency.md).
