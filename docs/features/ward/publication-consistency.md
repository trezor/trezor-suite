# Publishing a WARD write: the two-step commit

**Summary.** WARD stores its data in Evolu and keeps the wallet's current head in one place: the
WARD Manager, or each Trezor when there is no Manager. Suppose the head moves before the data
reaches the Evolu relay, and the writer then stops, for example because a phone went to the
background or an app crashed. Every other host is then stuck: it sees a head it cannot build.

The design prevents this in two parts:

- **A. Upload first, then move the head.** wardd waits until the relay confirms it has the data.
  Only then does it ask the Manager to move the head.
- **B. The Trezor keeps every change until it lands.** If a change does not end up in the head, the
  Trezor offers it again. Nothing the user confirmed is lost.

One case is not prevented: a dishonest host can move the head without uploading the data. It cannot
forge data, but the wallet's other hosts cannot build the new head. An honest Suite detects this and
offers a revert to the last state it can build; once the user confirms it on the Trezor, every host
works again, and only the change made through the dishonest host is lost. See
[Scenarios](#scenarios).

## Terms

| Term    | Meaning                                                                      |
| ------- | ---------------------------------------------------------------------------- |
| Record  | One stored step from one head to the next, with the entries it changed       |
| Head    | The wallet's current state: a counter and a root                             |
| Relay   | The Evolu server that every host syncs its records with                      |
| Manager | The server that holds the current head and accepts each move (an _advance_)  |
| Writer  | The host and the Trezor that make a change                                   |
| Adopt   | The Trezor takes the Manager's head as its own                               |
| Claim   | The Trezor's own copy of a change it authorized, kept until the change lands |

## The problem

The two stores behave differently:

|              | Evolu relay                                                      | Manager                                               |
| ------------ | ---------------------------------------------------------------- | ----------------------------------------------------- |
| Holds        | Each wallet's encrypted records; records are only ever added     | The current head                                      |
| Consistency  | Eventual: hosts catch up when they sync                          | Strict: one head, and each move names its predecessor |
| Confirmation | Per request; a completed sync round shows it has all our records | A signed acceptance                                   |

Without a Manager (the MVP), each Trezor's stored head plays the Manager's role.

The rule WARD needs: **any host must be able to build the current head.** So the record must be at
the relay before the head moves.

The risk is in Evolu's order of events. Evolu reports a write as stored once it is in the local
database, and uploads it later. Moving the head on that report would put the head ahead of the
data.

## A. Upload first, then move the head

```mermaid
sequenceDiagram
    participant D as wardd
    participant L as Local Evolu
    participant R as Relay
    participant WM as Manager

    D->>L: store record
    L-->>D: onSuccess (local commit)
    D->>L: requestSync
    L->>R: upload, reconcile
    R-->>L: ranges converge
    L-->>D: Complete, completeAt after the write
    D->>WM: advance
    WM-->>D: accepted
```

**How it works.**

1. wardd stores the record in its local Evolu.
2. It asks Evolu to sync now (`requestSync(ownerId)`).
3. It waits until the sync state reports `Complete` for that owner, with `completeAt` and
   `lastSentAt` later than the write.
4. Only then does it ask the Manager to advance.

`Complete` means the relay holds everything this host stored: no request is outstanding, nothing is
waiting to upload, and a round finished after the write. The WARD owner holds only WARD records, so
this includes the new record. The relay writes to disk (`synchronous=FULL`) before it answers.

**What it guarantees.**

- If the writer stops before the advance, the head has not moved. Nothing is ahead.
- If the writer stops after the advance, the record is already at the relay.
- Other hosts wait only for their own sync, never for the writer.

**Without a Manager (MVP).** The Trezor stores the head during catch-up. wardd waits for the relay
the same way before the catch-up. Two Trezors writing at once can still fork; only a Manager
prevents that.

**If the wait fails** (relay unreachable, no quota, timeout):

- wardd does not advance. It returns a retryable error such as `not_replicated`, with the reason.
- The Trezor's claim (B) stays open, and the next flush offers the change again. Suite tells the
  user the change is not published yet.
- The stored record stays as a dead row. It is harmless, as no head points at it.

**Costs.**

- One extra round trip to the relay per write.
- The write also waits for older uploads of the same wallet, including those blocked by quota. That
  is intended: a wallet that cannot upload should not publish.
- If another host syncs the Trezor during the wait, the device's Manager signature goes stale and
  the advance fails with a conflict, as any concurrent write would.

**Limits.**

- A dishonest host can skip the wait (scenario 2).
- If the relay loses data after confirming it, for example after a restore from backup, an honest
  Suite offers a revert to the last state it can build, as in scenario 2.
- The Manager's acceptance receipt is stored after the advance and may be lost before it is
  uploaded. It is needed only to roll forward after a Manager restore and for offline catch-up.

**Interfaces.** Evolu 8.30 has everything needed: `requestSync`, the `syncState` store (already
watched in `evoluBackend.ts`) and `onSuccess`. wardd adds one call, for example
`RelayLink.whenUploaded(since, timeout)`, and calls it before every head move.

**To check.** Just after a write, the sync state may still show the previous `Complete`. Comparing
`completeAt` with the time of the write handles that. The timing under Node and React Native
workers needs a test.

## B. The Trezor keeps every change until it lands

```mermaid
sequenceDiagram
    participant T as Trezor
    participant D as wardd
    participant R as Relay
    participant WM as Manager

    T->>T: authorize M to N, file a claim (value kept)
    T->>D: authorized step M to N
    D->>R: upload (A)
    R-->>D: converged
    D->>WM: advance
    alt accepted
        WM-->>D: accepted
        D->>T: sync: adopt N
        Note over T: N carries the change: claim settles, value dropped
    else not accepted (wait failed, writer stopped, race lost)
        D->>T: next sync: adopt a head without N
        Note over T: claim open: offered again on the next flush
    end
```

A claim is the Trezor's own record of a change it authorized: the entry, the value, and the step
that carries it. Queued changes already have claims. B adds them for live writes (`WardSetEntry`).

**Lifecycle.**

- **Filed** when the Trezor authorizes a step. The value stays on the Trezor.
- **Settled** when the Trezor adopts a head that contains the step. The value is dropped. Thanks to
  A, the step's record is already at the relay.
- **Offered again** when the Trezor adopts a head that does not contain the step. The change goes
  back to the queue, and the next flush publishes it as a normal write, with the usual conflict
  check and a new confirmation.

**Rules.**

- The Trezor holds a fixed number of open claims. When they are full, it refuses new writes until a
  flush publishes them.
- There is no hold: the Trezor adopts the Manager's head as usual and keeps working.
- Claims survive restarts.

**What it covers.** Every way a confirmed change can fail to land: a failed or skipped wait, a
suspended or crashed writer, a lost race.

**Limits.** Only the writing Trezor holds the claim. If that Trezor is lost, wardd still lists the
change (see [Changes the Manager never accepted](#changes-the-manager-never-accepted)).

**Firmware changes.**

- claims for live writes, with their values in flash;
- settling on adoption, and offering again, for live writes as for queued ones;
- a limit on open claims, and refusing writes when it is reached.

## Changes the Manager never accepted

A record can reach the relay but never become the head, because:

- the writer stopped between the upload and the advance,
- the advance failed, or
- another writer advanced first.

The Trezor authorized the change, but no head points at it. The writing Trezor offers it again (B).
Until then, or if that Trezor is lost, only wardd can see it.

| Case                     | Where the record starts       | Typical cause                                                       |
| ------------------------ | ----------------------------- | ------------------------------------------------------------------- |
| **Unaccepted extension** | At the Manager's current head | The writer stopped after the upload, or the Manager was unreachable |
| **Lost race**            | At an older head              | Two hosts wrote at once, and the loser stopped before it noticed    |

```mermaid
flowchart LR
    H["head H<br/>(Manager)"]
    U["N: unaccepted extension<br/>(authorized, never advanced)"]
    W["H + 1: accepted<br/>(another writer)"]
    L["N': lost race<br/>(from an older head)"]
    O["older head"]
    O --> H
    H -. "no acceptance" .-> U
    O -. "lost" .-> L
    H --> W
```

The lost race is handled by dead-branch recovery.

### Listed by wardd

On each sync, wardd lists the **unpublished links**: records that start on the Manager's chain but
are not part of it.

- It skips entries that already have the record's value: they were published since.
- It reports the rest in its status: the start, the end, and how many entries changed. This list is
  not verified by the Trezor.
- Suite shows "_n_ changes were saved but never published", and offers to publish or dismiss them.

### Decided on the Trezor

Suite sends one request per change, for example `WardRequeue`, with the record and the entry's
proofs. Any Trezor of the wallet can handle it. The Trezor does not trust wardd's list. It:

1. **Checks the record.** The record must start on the Trezor's verified history, and its
   `auth_commit` under `K_auth` must show that this wallet authorized it.
2. **Checks the entry** against the record's end root, and decrypts it with the app's key.
3. **Shows** the saved value next to the current one.
4. **Queues it** if the user confirms, as a new change on the current head.

The next flush publishes it as a normal write. The Trezor never signs the old record again: the user
confirms the value itself.

**Dismissing** is an explicit decision, confirmed on the Trezor with a hold. The Trezor signs every
outcome (queued, already current, already queued, dismissed) with the wallet's key, so any host can
verify it. wardd stores the signed decisions with the records, and no host lists a decided change
again. A decision with an invalid signature hides nothing.

**Without a Manager** this gap does not arise: catch-up makes the newest stored head current. Two
Trezors writing at once still fork, and the losing branch is offered the same way.

## Scenarios

| Scenario                        | Prevented                                               | Remains                                              |
| ------------------------------- | ------------------------------------------------------- | ---------------------------------------------------- |
| 1. Upload to the relay paused   | A head others cannot build; a change lost unseen        | The write is delayed and confirmed again             |
| 2. A host lies about the upload | Forged entries, a rolled-back Trezor, a reused approval | Other hosts stuck until the user approves a revert   |
| 3. Manager ahead of Evolu       | Any honest host causing it                              | As scenario 2                                        |
| 3. Manager behind Evolu         | A silent loss                                           | The change waits for its Trezor or the user          |
| 4. A host ignores the Manager   | Its writes becoming the head                            | The Trezor waits for a host that reaches the Manager |

### 1. Upload to the relay paused

Cause: the app is in the background, the network drops, the quota runs out, or Evolu stalls.

- **Paused before the advance:** the wait fails, so the head does not move and other hosts are
  unaffected. The Trezor's claim offers the change again on the next flush.
- **Paused after the advance:** the record is already at the relay. Only the receipt is delayed.
- **Another host paused:** it catches up when its own sync resumes. wardd reports it as waiting, not
  as an error.
- **Without a Manager:** wardd waits before the catch-up, so no Trezor stores a head others cannot
  build.
- **Remains:** the write is delayed. When the claims are full, the Trezor refuses new writes.

### 2. A host lies about the upload

A modified wardd, or another client, advances the Manager without uploading. It still needs the
Trezor and the user's confirmation.

- **Prevented:** forged entries, rolling the Trezor back, and reusing an old authorization. The head
  only carries steps the Trezor authorized and the Manager accepted.
- **Not prevented:** other hosts see a head they cannot build, so they cannot read or write past it.
  B does not help here: the Trezor adopts the head from this host, which does have the record, so
  the claim settles. The change exists only on that host.
- **Detected:** an honest wardd reports a Manager head it cannot build, and names the missing step.
- **Recovered by a revert.** An honest Suite offers to revert to the last state M it can build. The
  user confirms M on a Trezor, and the Manager advances to a new head with M's root. A revert does
  not need the missing record, so every host can build the head again. The change made through the
  dishonest host is lost and must be entered again; if its record turns up later, it can be added
  back.
- **Server side:** S1 does not help, as the host can upload anything. S2 makes the host hand the
  record to the Manager, but it can hand over garbage. Other hosts detect it, and stay stuck.

This is the one case the design does not prevent. It costs availability until the user approves
the revert, and only for this wallet.

### 3. The Manager ahead of or behind Evolu

**Ahead:** the head names a record that is not at the relay.

- Honest writers cannot cause it (A). A dishonest host can (scenario 2).
- If the relay itself loses data, for example after a restore from backup, an honest Suite offers
  a revert, as in scenario 2.
- A host that has not synced yet sees this briefly, until its own sync completes (scenario 1).

**Behind:** a record at the relay that no head carries.

- For the causes, see [Changes the Manager never accepted](#changes-the-manager-never-accepted).
- The writing Trezor offers the change again. wardd lists it on every host, and any Trezor of the
  wallet can queue or dismiss it.
- A Manager restored from backup rolls forward from the acceptance receipts.
- **Remains:** the change waits for the Trezor or the user. It is never lost silently.

### 4. A host ignores the Manager

The host stores records but never advances the Manager or reads its head: it is offline,
misconfigured, or ignores the Manager.

- **Prevented:** its writes never become the head, as the Trezor adopts only heads the Manager
  accepted. Other hosts list its records as unpublished.
- **Bounded:** the Trezor accepts no new write until it adopts the Manager's head, so this host
  cannot pile up changes. The next sync through a host that reaches the Manager offers the change
  again.
- **Reads:** the host cannot roll the Trezor back, but it can keep the Trezor on its last head.
  Reads through it may be stale; freshness needs the Manager.
- **Without a Manager (MVP)** this is normal operation, and two Trezors writing at once fork.

## Alternatives considered

### Hold adoption until the upload (rejected)

The idea: advance the Manager first and upload afterwards, but keep the Trezor from adopting the new
head until the upload finishes. The claim stays open in the meantime.

```mermaid
sequenceDiagram
    participant T as Trezor
    participant D as wardd
    participant R as Relay
    participant WM as Manager
    participant O as Other host

    T->>D: authorized step M to N (claim filed)
    D->>WM: advance
    WM-->>D: accepted
    O->>WM: fetch head: N
    Note over O,R: N's record is not at the relay yet: the other host is stuck
    Note over T,D: adoption held, the Trezor accepts no write
    D->>R: upload
    R-->>D: converged
    D->>T: sync: adopt N, claim settles
```

Why it is rejected:

- **The head is still ahead of the data.** Only the writing Trezor waits. Other hosts see the new
  head at once, and are stuck if the writer stops. That is the problem this page sets out to solve.
- **A already does the job.** With A the record is at the relay before the advance, so a claim that
  settles on adoption is already safe.
- **It cannot be enforced.** The hold is up to the host. A dishonest host skips it. Another honest
  host that syncs the same Trezor ends it, unless all hosts coordinate.
- **It blocks the Trezor.** The Trezor accepts no write until it adopts. For a phone in the
  background, that lasts until the user opens the app again.
- **It must survive restarts,** and every host must respect it.
- **Recovery means moving the head back.** If the record is lost during the hold, other hosts stay
  stuck until the head is moved back. A and B never need that.

### Server-side options

The Suite Sync Manager does not yet speak wardd's protocol. Its `POST /ward/commit` takes
`{wardId, counter, mac}` and compares counters, but checks no device signature and no predecessor
root. It needs the v1 protocol anyway, so new interfaces are cheap now.

The relay and the Manager are separate processes. They share only Postgres (quotas and heads). The
relay keeps records in its own SQLite file and has no hook after a write.

#### S1. The Manager checks the relay before accepting (not chosen)

The advance carries the Evolu owner id and the timestamp of the record's message (read from
`evolu_history`). The Manager looks it up in the relay's `evolu_message` table.

- **It proves little:** only that some encrypted message exists at that timestamp. Evolu encrypts
  each upload with a fresh nonce, so nobody can check its content.
- **No help against a dishonest host,** which can upload anything at that timestamp.
- **Privacy cost:** the Manager learns which Evolu owner belongs to which wallet.
- **Needs:** a lookup from the Manager into the relay's SQLite (a shared volume or an RPC), and two
  new fields in `advance`.
- **Verdict:** it only enforces A against buggy clients.

#### S2. The Manager stores the record with the head (fallback)

The advance carries the record itself, encrypted with a key derived from the WARD owner secret, so
the Manager sees only its size. The Manager stores the record and the head in one Postgres
transaction. A host that lacks a record fetches it from the Manager.

- **Gain:** the head and its data commit together, without depending on Evolu's confirmation.
- **Needs:** a new `advance` field, an escrow table, an authenticated read, a fallback path in
  wardd, and a key derivation.
- **Retention:** the last _k_ steps per wallet, or for a fixed time. Records are small: at most
  eight sealed leaves per step.
- **Cost:** the Manager would hold recent encrypted data, which it is designed not to. It also adds
  storage, rate limits per wallet, and threat-model work.
- **Verdict:** the fallback if A and B prove insufficient, for example for hosts that are rarely
  online long enough to finish an upload.

#### S3. Commit through the log (rejected)

The Manager would accept a head only once the relay has received the record.

- The relay sees only ciphertext and has no hook after a write, so this needs a side channel. It
  amounts to S1, started by the server.
- The Trezor would learn the result later, and its session-bound Manager signature could expire
  first.
- Removing that session binding would change the security model that F8.6 relies on.

## What is needed

| Part      | Change                                                                                      |
| --------- | ------------------------------------------------------------------------------------------- |
| wardd     | Wait for the relay before every head move (A); list unpublished changes on each sync        |
| Connect   | Carry the list in the status result, and a method for the requeue request                   |
| Firmware  | A claim for every write, settled when an adopted head contains it (B)                       |
| Firmware  | `WardRequeue`: check the record and the entry, show the entry, and queue it on confirmation |
| Suite     | Show the count and the entries, and offer to publish or dismiss them                        |
| Dismissal | Signed by the Trezor, so it holds on every host                                             |

wardd's list alone makes every such change visible. `WardRequeue` then lets any Trezor of the
wallet recover it without retyping the value.

## Decisions

1. **A** before every head move, the MVP catch-up included. Test the timing on React Native.
2. **B:** every write keeps a claim on the writing Trezor until a head contains it; otherwise the
   change is offered again.
3. **Unpublished changes** are listed by wardd and decided on the Trezor with `WardRequeue`.
4. **Holding adoption is rejected:** the head still runs ahead of the data, and A already does the
   job.
5. **When the Suite Sync Manager moves to v1,** decide on S2 with the threat model in mind. S1 adds
   little after A, and S3 is rejected.

Back to [WARD in Trezor Suite](../ward.md).
