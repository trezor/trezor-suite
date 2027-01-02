import { OPS } from './ops';
import * as pushdata from './pushdata';

/**
 * Encodes a single data blob as a standard `OP_RETURN <pushdata>` output script,
 * matching Bitcoin Core's `CScript() << OP_RETURN << data` and Trezor firmware's
 * `output_script_paytoopreturn`. Unlike `script.compile`, one-byte payloads such as
 * `01`–`10` and `81` stay length-prefixed (`6a0101`, `6a0181`) instead of being
 * collapsed into `OP_1`–`OP_16` / `OP_1NEGATE`.
 */
export const encodeOpReturn = (data: Buffer): Buffer => {
    const pushSize = pushdata.encodingLength(data.length);
    const output = Buffer.allocUnsafe(1 + pushSize + data.length);
    output.writeUInt8(OPS.OP_RETURN, 0);
    pushdata.encode(output, data.length, 1);
    data.copy(output, 1 + pushSize);

    return output;
};

/**
 * Decodes a single-push `OP_RETURN <pushdata>` output script into its payload bytes.
 * Only accepts canonical length-prefixed pushdata (matching `encodeOpReturn` and Trezor
 * firmware's `PAYTOOPRETURN`): rejects multi-push scripts, trailing bytes, truncated
 * pushes, non-minimal pushdata opcodes (e.g. `OP_PUSHDATA1` for `< 76` bytes), and
 * opcode-encoded pushes (`OP_1`–`OP_16`, `OP_1NEGATE`).
 */
export const decodeOpReturn = (output: Buffer): Buffer | undefined => {
    if (output.length < 2 || output[0] !== OPS.OP_RETURN) {
        return undefined;
    }

    const pushOpcode = output[1];
    if (pushOpcode === undefined || pushOpcode > OPS.OP_PUSHDATA4) {
        return undefined;
    }

    const decoded = pushdata.decode(output, 1);
    if (!decoded) {
        return undefined;
    }

    // Reject non-minimal pushdata opcodes (e.g. OP_PUSHDATA1 for lengths < 76)
    if (decoded.size !== pushdata.encodingLength(decoded.number)) {
        return undefined;
    }

    const dataStart = 1 + decoded.size;
    if (dataStart + decoded.number !== output.length) {
        return undefined;
    }

    return output.subarray(dataStart);
};
