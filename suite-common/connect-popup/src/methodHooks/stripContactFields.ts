import type { CallMethodKeys } from '@trezor/connect';

import type { CompatibilityHookResult } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const withoutOutputContactFields = (output: unknown) => {
    if (!isRecord(output)) return output;

    const { contact_pubkey, contact_signature, ...bareOutput } = output;

    return bareOutput;
};

const withoutContactAttestation = (request: unknown) => {
    if (!isRecord(request)) return request;

    const { contactAttestation, ...bareRequest } = request;

    return bareRequest;
};

const stripPayload = (method: CallMethodKeys, payload: Record<string, unknown>) => {
    if (method === 'signTransaction') {
        const { wardd, ...bareCall } = payload;

        return Array.isArray(bareCall.outputs)
            ? { ...bareCall, outputs: bareCall.outputs.map(withoutOutputContactFields) }
            : bareCall;
    }

    if (method === 'getAddress') {
        const { contactAttestation, ...bareCall } = payload;

        return Array.isArray(bareCall.bundle)
            ? { ...bareCall, bundle: bareCall.bundle.map(withoutContactAttestation) }
            : bareCall;
    }

    return payload;
};

/**
 * Contact attestation is Suite's own. On signTransaction, contact fields and `wardd` make Connect
 * sync the device's WARD through the local wardd and pull a contact's name from it; on getAddress,
 * `contactAttestation` makes the device sign the address with the wallet's identity key. A host
 * app's call goes on without them: its outputs are signed as bare addresses and its addresses are
 * not attested.
 */
export const stripContactFields = <M extends CallMethodKeys>(
    call: CompatibilityHookResult<M>,
): CompatibilityHookResult<M> => {
    // Payloads are untrusted: one that is not an object is left for Connect to reject.
    if (!isRecord(call.payload)) return call;

    return {
        ...call,
        payload: stripPayload(call.method, call.payload) as CompatibilityHookResult<M>['payload'],
    };
};
