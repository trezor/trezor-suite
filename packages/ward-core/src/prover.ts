import artifact from './ward-prover.json';

type Exports = {
    memory: WebAssembly.Memory;
    key_ptr(): number;
    commit_ptr(): number;
    root_ptr(): number;
    input_ptr(len: number): number;
    output_ptr(): number;
    set(): void;
    remove(): void;
    root(): number;
    rebuild_root(): number;
    prove(): number;
    verify_get(): number;
    verify_insert(): number;
    verify_replace(): number;
    verify_remove(): number;
    value_digest(): number;
    empty_root(): number;
};

/** A proof or operand the trie refuses, with the reason `rust/trezor-ward` gives. */
export class WardTrieError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'WardTrieError';
    }
}

export type VerifyOp = 'get' | 'insert' | 'replace' | 'remove';

let compiled: WebAssembly.Module | undefined;

/**
 * Firmware's `rust/trezor-ward`, compiled to WebAssembly (see the README). Each instance holds one
 * tree; the verifier calls hold none and run on the shared `verifier()`.
 */
export class Prover {
    private readonly api: Exports;

    constructor() {
        compiled ??= new WebAssembly.Module(
            Uint8Array.from(atob(artifact.wasm), c => c.charCodeAt(0)),
        );
        this.api = new WebAssembly.Instance(compiled).exports as Exports;
    }

    private write(pointer: number, bytes: Uint8Array) {
        if (bytes.length !== 32) throw new Error('WARD trie operands must be 32 bytes');
        new Uint8Array(this.api.memory.buffer, pointer, 32).set(bytes);
    }

    private input(bytes: Uint8Array) {
        // Allocating may grow the memory, which replaces its buffer.
        const pointer = this.api.input_ptr(bytes.length);
        new Uint8Array(this.api.memory.buffer, pointer, bytes.length).set(bytes);
    }

    private output(length: number): Uint8Array {
        return new Uint8Array(this.api.memory.buffer, this.api.output_ptr(), length).slice();
    }

    private result(length: number): Uint8Array {
        if (length < 0) {
            throw new WardTrieError(new TextDecoder().decode(this.output(-length)));
        }

        return this.output(length);
    }

    set(key: Uint8Array, digest: Uint8Array) {
        this.write(this.api.key_ptr(), key);
        this.write(this.api.commit_ptr(), digest);
        this.api.set();
    }

    remove(key: Uint8Array) {
        this.write(this.api.key_ptr(), key);
        this.api.remove();
    }

    root(rebuild = false): Uint8Array {
        return this.output(rebuild ? this.api.rebuild_root() : this.api.root());
    }

    proof(key: Uint8Array): Uint8Array {
        this.write(this.api.key_ptr(), key);

        return this.output(this.api.prove());
    }

    /**
     * Checks `proof` against the trusted `root` for `key`. `get` returns the value digest (empty
     * for a key proven absent); the changes return the root they produce.
     */
    verify(
        op: VerifyOp,
        root: Uint8Array,
        key: Uint8Array,
        proof: Uint8Array,
        digest?: Uint8Array,
    ): Uint8Array {
        this.write(this.api.root_ptr(), root);
        this.write(this.api.key_ptr(), key);
        if (digest) this.write(this.api.commit_ptr(), digest);
        this.input(proof);

        return this.result(this.api[`verify_${op}`]());
    }

    valueDigest(value: Uint8Array): Uint8Array {
        this.input(value);

        return this.result(this.api.value_digest());
    }

    emptyRoot(): Uint8Array {
        return this.result(this.api.empty_root());
    }
}

let shared: Prover | undefined;

export const verifier = () => (shared ??= new Prover());
