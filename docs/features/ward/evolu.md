# WARD on Evolu

**Summary.** wardd stores each wallet's WARD records in Evolu, under a WARD owner of their own. Once
Suite has paid for that owner's storage, the Suite Sync relay copies the records between the user's
hosts.

```mermaid
sequenceDiagram
    participant UI as Suite
    participant C as Connect
    participant T as Trezor
    participant D as wardd
    participant QM as Quota Manager
    participant R as Evolu relay

    UI->>C: open WARD for the unlocked wallet
    C->>T: EvoluGetNode (delegated identity proof)
    T-->>C: Evolu node
    C->>C: owner secret = SLIP-21(node, "WARD")
    C->>D: openStore(ward_id, owner secret)
    D-->>C: owner id, status (no_storage, bytes needed)
    C-->>UI: wardOwnerId, status
    UI->>QM: allocate storage for wardOwnerId (delegated key)
    QM-->>R: admit owner, set limit
    UI->>D: storage granted
    D->>R: connect, replicate
```

## The WARD owner

- **One per wallet.** Its secret is the SLIP-21 child `"WARD"` of the wallet's Evolu node. Its id is
  derived the same way as Suite's own owner id.
- **Who sees what.** Only Connect sees the Evolu node, which the device releases after a delegated
  identity proof. wardd receives only the owner secret. Third parties receive neither.
- **Kept apart.** The WARD owner is separate from Suite's own Suite Sync owner, so Suite's data and
  WARD records never share rows or a schema.

## The records

wardd keeps a log that is only ever added to, in two tables:

| Table             | One row is                                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `wardLink`        | One step: from head, to head, the changed leaves and the device's authorization. A batch is one row. |
| `wardAttestation` | One Manager receipt                                                                                  |

Rows are written once and never updated. Evolu merges rows by last writer, so rows that could change
might mix two competing branches into a tree no device built. Instead, every replica rebuilds the
trie by replaying the steps from the start.

There is one Evolu instance per wallet. It stores SQLite in the data directory on desktop,
SQLite-wasm in OPFS in the browser, and Evolu's React Native SQLite on mobile.

## What a malicious host cannot do

A host holding the owner secret can write whatever Evolu allows, but it cannot hide or remove what
the relay and the other hosts already hold:

- **Soft deletes and overwrites hide nothing.** Evolu deletes a row by writing `isDeleted`, and an
  update writes a new value. Every earlier value stays in Evolu's history, which replicates to every
  host. wardd reads that history, not the current rows, so a deleted, overwritten or moved record is
  still seen.
- **The owner cannot be rotated.** The WARD owner is derived from the wallet's Evolu node, so every
  honest host uses the same one. Records a host stores under another owner are simply withheld (see
  [the two-step commit](./publication-consistency.md), scenario 2). Evolu also cannot change an
  owner's write key on a relay.
- **Only the relay's operator can delete data.** Evolu's sync protocol has no delete message, and a
  client's own deletion removes only its local database. The Quota Manager can only add to an
  owner's storage, never take it away. If the relay loses data anyway, any honest host that synced
  uploads it again; if none has it, an honest Suite offers a revert.

## Paying for storage and replicating

- **wardd never holds the device's delegated Suite Sync key.** It reports what the owner needs, and
  Suite allocates storage from the device's quota. Suite signs that allocation the same way it does
  for its own owner.
- **Storage grows in steps** of 64 KiB, before the free part falls below 16 KiB. It never takes the
  last part of the device's quota.
- **wardd connects to the relay only once the owner has storage.** The relay turns away an owner
  without it.
- **A refusal never fails the local store.** The record stays on this host, but it is not published:
  the head does not move until the relay has it (see [the two-step commit](./publication-consistency.md)).
  The status shows why: `no_storage`, `quota_full` or the relay unreachable, with the number of
  records waiting and the bytes needed.
- **When storage grows,** wardd syncs everything again, because the relay does not ask again for
  records it refused.

Back to [WARD in Trezor Suite](../ward.md).
