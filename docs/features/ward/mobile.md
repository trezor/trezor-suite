# WARD on Android and iPhone

**Summary.** Suite mobile runs WARD like the other Suite hosts, with three differences: wardd runs
inside the app, the trie is a native build, and third-party wallets reach it by deep link.

```mermaid
flowchart LR
    Trezor["Trezor"]
    subgraph App["Suite mobile"]
        UI["Suite UI"]
        Connect["Connect"]
        Prov["wardProvider<br/>direct call"]
        Wardd["wardd in-process<br/>native trezor-ward<br/>Evolu RN SQLite"]
    end
    Wallet["Mobile wallet"]
    Cloud["Suite Sync<br/>(relay, Quota Manager,<br/>WARD Manager)"]

    Trezor <-->|"USB / BLE (Android)<br/>BLE only (iPhone)"| Connect
    UI --> Connect
    Wallet -->|"deep link<br/>(connect-mobile)"| Connect
    Connect -.->|"result via callback URL"| Wallet
    Connect <--> Prov
    Prov <--> Wardd
    Wardd <--> Cloud
```

## wardd inside the app

iOS does not let other apps reach a background service, and Android uses the same design for
consistency. So Suite mobile runs wardd inside the app:

- The `wardProvider` is a direct call, with no socket and no token.
- wardd stores its records with Evolu's React Native SQLite, which Suite Sync on mobile already uses.

## The trie

The firmware crate `rust/trezor-ward` is built natively: an Android library and an iOS static
library, behind a React Native module with the same interface as the wasm prover.

## Device link

- Android connects over USB or Bluetooth.
- iPhone connects over Bluetooth only, so only Bluetooth models (Safe 7) work there.
- Both links run the Trezor Host Protocol, so the WARD application role applies.

## Lifecycle

The OS suspends an app in the background, so sync and flush run only while Suite mobile is open
with the device connected. This does not hold up other hosts: the head moves only once the relay has
the records. A write that cannot reach the relay is not published, and the device keeps the change
and offers it again on the next flush. See [the two-step commit](./publication-consistency.md).

## Third-party mobile wallets

Each app has its own sandbox, so no other app can reach Suite's wardd. Mobile wallets call WARD
through `@trezor/connect-mobile`:

1. The wallet opens `https://connect.trezor.io/9/deeplink/1/?method=…&params=…&callback=…`.
   The link opens Suite mobile.
2. Suite mobile runs the call through its Connect popup flow: it checks the `ward` permission,
   waits for the device, then runs the sync, the call and the publishing in one device
   session.
3. Suite mobile opens the callback URL with the result, which takes the user back to the wallet.

One deep link is one WARD operation. `wardFlushQueue` publishes one queued entry per call, and
the call must name it.

- **Verified callbacks only.** The caller is identified by the callback URL's origin. Custom URL
  schemes are not unique: another app can register the same one. So Suite grants `ward` only to an
  `https` callback, which Android App Links and iOS Universal Links tie to the domain's own app.
- **One channel.** Suite mobile holds the connection to the Trezor, and every device call of the
  wallet goes through Suite.
- **Replication.** Suite returns success only once the relay has the record and the WARD Manager
  has accepted it. If the relay does not confirm in time, the app is told the write was not
  published. The head did not move, and the device keeps the change and offers it again.

Back to [WARD in Trezor Suite](../ward.md).
