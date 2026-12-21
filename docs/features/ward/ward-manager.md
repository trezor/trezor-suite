# WARD Manager

**Summary.** The WARD Manager keeps each wallet's changes in order, and confirms which head is
current. Suite never calls it directly: wardd is its only client. The MVP ships without a Manager.

```mermaid
flowchart LR
    Trezor["Trezor<br/>verifies attestations<br/>(Manager key in firmware)"]
    subgraph Host["Suite (any platform)"]
        Connect["Connect"]
        Wardd["wardd<br/>WM client, receipts"]
    end
    subgraph Cloud["Suite Sync service"]
        WM["WARD Manager"]
        DB[("PostgreSQL<br/>one register per wallet")]
        KMS["KMS<br/>Manager signing key"]
        Relay[("Evolu relay")]
    end

    Trezor <-->|"session proof, advances"| Connect
    Connect <-->|"wardd protocol"| Wardd
    Wardd -->|"HTTPS: challenge, enrol,<br/>open, attest, advance"| WM
    WM --> DB
    WM -->|"sign"| KMS
    Wardd <-->|"receipts in wardAttestation"| Relay
```

## What it does

- **Keeps one register per wallet:** the current head and the step that reached it. It holds no
  entries, no history and no wallet keys.
- **Accepts a change** only if the wallet signed it and it starts at the head in the register. If
  two writers compete, the first wins; the other syncs and tries again.
- **Signs attestations of the head,** bound to a nonce from the device. The device can then tell a
  live answer from a replayed one.

The Manager vouches only for freshness and order. The device still checks the wallet's own signed
history before it adopts a head.

## How Suite uses it

1. A sync starts in wardd, which fetches a challenge from the Manager.
2. The device signs a session proof through Connect, and wardd opens a session with it.
3. The Manager returns an attestation of the head. wardd stores it as a receipt, and gives the device
   the chain from the head the device has.
4. On a write, wardd stores the new step locally, uploads it to the relay, and only then asks the
   Manager to advance (see [the two-step commit](./publication-consistency.md)).

```mermaid
sequenceDiagram
    participant C as Connect
    participant T as Trezor
    participant D as wardd
    participant WM as WARD Manager

    C->>D: sync conversation
    D->>WM: challenge
    WM-->>D: challenge
    D->>C: WardSync(challenge)
    C->>T: forward
    T-->>C: session proof, nonce
    C->>D: answer
    D->>WM: open session
    WM-->>D: attestation of head N
    D->>C: attestation + chain N..M
    C->>T: forward
    T-->>C: adopted N
    C->>D: answer
    D-->>C: result
```

## Deployment

- It runs in the Suite Sync service, next to the Quota Manager, and shares its ingress and
  database. The signing key stays in KMS.
- The environment (local, staging, production) is chosen together with the relay and the Quota
  Manager.
- Browser hosts reach it with `fetch`; the Manager allows Suite's origins through CORS.
- Rate limits apply per wallet and per IP. wardd reports throttling and errors as `wm_unreachable`.

## Without a Manager (MVP)

The firmware is built with `--ward-without-wm`, and wardd runs with `--without-wm`.

- A sync becomes a catch-up, and the device stores the head it catches up to.
- Every write carries a step signature, which wardd checks.
- Suite labels reads as manager-free.
- Two devices writing at once can fork, and the user decides how to recover.

## When it is unreachable

wardd reports `wm_unreachable`, and the device keeps its head. Suite offers a catch-up to a cached
attestation and shows its signed date. It never falls back to one silently.

Back to [WARD in Trezor Suite](../ward.md).
