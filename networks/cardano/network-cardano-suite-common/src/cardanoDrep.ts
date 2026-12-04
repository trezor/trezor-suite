import { bech32 } from '@scure/base';

import { MessagesSchema as PROTO } from '@trezor/protobuf';

export const CARDANO_ALWAYS_ABSTAIN_DREP_ID = 'drep_always_abstain';
export const CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID = 'drep_always_no_confidence';

const DREP_HASH_LENGTH = 28;
const DREP_CIP129_PAYLOAD_LENGTH = DREP_HASH_LENGTH + 1;
// https://cips.cardano.org/cip/CIP-0129: DRep key type 0010 joined with credential type 0010 / 0011
const DREP_CIP129_KEY_HASH_HEADER = 0x22;
const DREP_CIP129_SCRIPT_HASH_HEADER = 0x23;

export type CardanoDrepCredential = {
    type: PROTO.CardanoDRepType.KEY_HASH | PROTO.CardanoDRepType.SCRIPT_HASH;
    hex: string;
};

const decodeDrepCip129Payload = (bytes: Uint8Array): CardanoDrepCredential | null => {
    const hex = Buffer.from(bytes.subarray(1)).toString('hex');

    switch (bytes[0]) {
        case DREP_CIP129_KEY_HASH_HEADER:
            return { type: PROTO.CardanoDRepType.KEY_HASH, hex };
        case DREP_CIP129_SCRIPT_HASH_HEADER:
            return { type: PROTO.CardanoDRepType.SCRIPT_HASH, hex };
        default:
            return null;
    }
};

// https://cips.cardano.org/cip/CIP-0105#drep-keys-1
const decodeDrepCip105Payload = (
    bytes: Uint8Array,
    prefix: string,
): CardanoDrepCredential | null => {
    if (bytes.length !== DREP_HASH_LENGTH) return null;

    const hex = Buffer.from(bytes).toString('hex');

    switch (prefix) {
        case 'drep':
        case 'drep_vkh':
            return { type: PROTO.CardanoDRepType.KEY_HASH, hex };
        case 'drep_script':
            return { type: PROTO.CardanoDRepType.SCRIPT_HASH, hex };
        default:
            return null;
    }
};

export const decodeCardanoDrepId = (drepId: string): CardanoDrepCredential | null => {
    try {
        const { prefix, bytes } = bech32.decodeToBytes(drepId);

        return prefix === 'drep' && bytes.length === DREP_CIP129_PAYLOAD_LENGTH
            ? decodeDrepCip129Payload(bytes)
            : decodeDrepCip105Payload(bytes, prefix);
    } catch {
        return null;
    }
};

export const validateCardanoDrep = (drepId: string) => decodeCardanoDrepId(drepId) !== null;

const encodeCardanoDrepIdCip129 = ({ type, hex }: CardanoDrepCredential) => {
    const header =
        type === PROTO.CardanoDRepType.KEY_HASH
            ? DREP_CIP129_KEY_HASH_HEADER
            : DREP_CIP129_SCRIPT_HASH_HEADER;

    return bech32.encode(
        'drep',
        bech32.toWords(Uint8Array.from([header, ...Buffer.from(hex, 'hex')])),
    );
};

export const normalizeCardanoDrepId = (drepId: string) => {
    const credential = decodeCardanoDrepId(drepId);

    return credential === null ? null : encodeCardanoDrepIdCip129(credential);
};

export const isCardanoDrepIdCip129 = (drepId: string) =>
    normalizeCardanoDrepId(drepId) === drepId.toLowerCase();

export const areCardanoDrepIdsEqual = (drepIdA?: string | null, drepIdB?: string | null) => {
    if (!drepIdA || !drepIdB) return false;
    if (drepIdA === drepIdB) return true;

    const normalizedDrepIdA = normalizeCardanoDrepId(drepIdA);

    return normalizedDrepIdA !== null && normalizedDrepIdA === normalizeCardanoDrepId(drepIdB);
};

type GetCardanoDrepIdParams = {
    /** The DRep id as the backend reports it. */
    drepId: string;
    /** The backend's flag for a script DRep. */
    hasScript: boolean;
};

// The canonical id of a DRep the backend reports, as a staking position carries it too.
export const getCardanoDrepId = ({ drepId, hasScript }: GetCardanoDrepIdParams): string => {
    const credential = decodeCardanoDrepId(drepId);
    // Predefined ids (`drep_always_abstain`, `drep_always_no_confidence`) are not bech32.
    if (credential === null) return drepId;

    // A legacy `drep1…` id spells key and script hashes alike; the backend flag tells them apart.
    return encodeCardanoDrepIdCip129({
        ...credential,
        type: hasScript ? PROTO.CardanoDRepType.SCRIPT_HASH : credential.type,
    });
};
