/**
 * The WARD Merkle trie, as firmware's `rust/trezor-ward` defines it: the same crate the device
 * verifies with, compiled to WebAssembly (`prover.ts`). Nothing of the trie is implemented here:
 * these are the device's checks, in the shape the host and its tests call them, each one
 * delegated to the crate's verifier.
 *
 * A proof crosses the wire as its steps, each 33 bytes (the crit bit, one byte for a 32-byte
 * key, then the sibling), LEAF-TO-ROOT, and the leaf it ends at travels separately: the entry
 * itself when present, the witness when absent. The crate's proof is the leaf followed by the
 * steps, which is what each check assembles.
 */
import { type BytesLike, concatBytes, equalBytes, toBytes } from './bytes';
import { WardTrieError, verifier } from './prover';

export { WardTrieError };

/** One step of a proof on the wire: the crit bit and the sibling digest. */
export const PROOF_ELEM_LEN = 33;

/** The root of the empty tree. */
export const EMPTY_ROOT = verifier().emptyRoot();

/**
 * The leaf commitment, over the sealed content only, so a host with no keys can compute it. The
 * sealed identity is not committed -- entry_key authenticates it.
 */
export const valueDigest = (sealedContent: BytesLike | null | undefined): Uint8Array =>
    verifier().valueDigest(toBytes(sealedContent));

/** The crate's proof: the leaf the lookup ends at, then the steps leaf-to-root. */
const proofBytes = (
    leafKey: Uint8Array,
    leafDigest: Uint8Array,
    steps: readonly Uint8Array[],
): Uint8Array => concatBytes(leafKey, leafDigest, ...steps);

/** A check that answers `false` where the crate refuses the proof. */
const holds = (check: () => boolean): boolean => {
    try {
        return check();
    } catch (e) {
        if (e instanceof WardTrieError) return false;
        throw e;
    }
};

/** `entryKey` is in the tree with `root`, with the value digest `commit`. */
export const verifyMembership = (
    entryKey: Uint8Array,
    commit: Uint8Array,
    proof: readonly Uint8Array[],
    root: Uint8Array,
): boolean =>
    holds(() =>
        equalBytes(
            verifier().verify('get', root, entryKey, proofBytes(entryKey, commit, proof)),
            commit,
        ),
    );

/** `entryKey` is absent from the tree with `root`: the witness leaf ends its lookup path. */
export const verifyNonmembership = (
    entryKey: Uint8Array,
    witnessKey: Uint8Array,
    witnessCommit: Uint8Array,
    proof: readonly Uint8Array[],
    root: Uint8Array,
): boolean =>
    !equalBytes(witnessKey, entryKey) &&
    holds(
        () =>
            verifier().verify('get', root, entryKey, proofBytes(witnessKey, witnessCommit, proof))
                .length === 0,
    );

const requireSettled = (storedRoot: Uint8Array | null | undefined): Uint8Array => {
    if (!storedRoot) throw new WardTrieError('no trusted root');

    return storedRoot;
};

/** The root after inserting `(entryKey, newCommit)`, having proved `entryKey` absent. */
export const insertRoot = (
    entryKey: Uint8Array,
    newCommit: Uint8Array,
    proof: readonly Uint8Array[],
    storedRoot: Uint8Array,
    witnessKey?: Uint8Array | null,
    witnessCommit?: Uint8Array | null,
): Uint8Array => {
    const root = requireSettled(storedRoot);
    if (equalBytes(root, EMPTY_ROOT)) {
        if (proof.length || witnessKey) throw new WardTrieError('an empty tree takes no witness');

        return verifier().verify('insert', root, entryKey, new Uint8Array(0), newCommit);
    }
    if (!witnessKey || !witnessCommit) {
        throw new WardTrieError('insert needs a non-membership witness');
    }

    return verifier().verify(
        'insert',
        root,
        entryKey,
        proofBytes(witnessKey, witnessCommit, proof),
        newCommit,
    );
};

/** The root after deleting a present leaf. */
export const deleteRoot = (
    entryKey: Uint8Array,
    oldCommit: Uint8Array,
    proof: readonly Uint8Array[],
    storedRoot: Uint8Array,
): Uint8Array =>
    verifier().verify(
        'remove',
        requireSettled(storedRoot),
        entryKey,
        proofBytes(entryKey, oldCommit, proof),
    );

/** The root after replacing a present leaf's value. */
export const updateRoot = (
    entryKey: Uint8Array,
    oldCommit: Uint8Array,
    newCommit: Uint8Array,
    proof: readonly Uint8Array[],
    storedRoot: Uint8Array,
): Uint8Array =>
    verifier().verify(
        'replace',
        requireSettled(storedRoot),
        entryKey,
        proofBytes(entryKey, oldCommit, proof),
        newCommit,
    );
