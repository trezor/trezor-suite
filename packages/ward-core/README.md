# @trezor/ward-core

The host's side of WARD, the device's authenticated record store: the Merkle trie a host keeps for a
wallet, the proofs it serves the device, and the log of transitions that built it.

The host holds only sealed data and never a key. Every answer it gives is checked by the device
against the root the device itself stored, so the host is trusted for availability only.

## The trie

The trie is firmware's `rust/trezor-ward`, the crate the device verifies with, compiled to
WebAssembly (`src/ward-prover.json`). Nothing of the trie is implemented in TypeScript: `trie.ts`
calls the crate's verifier, and `Prover` holds a tree for the host.

To rebuild the WebAssembly after the crate changes, run from a firmware checkout:

```sh
rust/ward-prover/build.sh <path to trezor-suite>
```

A leaf commits to its sealed content only (`valueDigest`), so a host without keys can compute it.
The sealed identity is stored beside the leaf; the entry key authenticates it.

## Proofs on the wire

A proof is a list of steps from the leaf to the root, each 33 bytes: the crit bit (one byte, for a
32-byte key) and the sibling digest. The leaf the lookup ends at travels separately: the entry
itself when it is present, the nearest leaf (the witness) when it is absent.

During a batched flush the device folds several changes before the host stores any of them. Each
pull then names the changes folded so far (`staged`), and the host proves against that running tree
instead of the stored one.

## Transitions

Every write the device makes is one transition, a link from `(counter, root)` to
`(counter', root')`, authorised by the device (`auth_commit`). The host records the operation (commit
or revert) beside it because it cannot derive it: telling them apart takes the device's `K_auth`.

The device walks the history back from a state (`linksEndingAt`, `WardChainRequest`), only through
links that raise the counter, so every walk ends. When several links end at one state, the log's
`choose` picks one; by default the newest.

`applyResult` applies what the device confirms and records one link. A host runs it as one local
transaction and publishes the result only after it commits.

## Conformance vectors

`mocks/mockVectors.json` holds roots, proofs and commits computed by trezorlib's `ward_trie`, the
firmware's reference. Regenerate them when it changes, with the firmware checkout's Python
environment:

```sh
TREZOR_FIRMWARE=<path to trezor-firmware> \
    <path to trezor-firmware>/.venv/bin/python packages/ward-core/scripts/gen-vectors.py
```
