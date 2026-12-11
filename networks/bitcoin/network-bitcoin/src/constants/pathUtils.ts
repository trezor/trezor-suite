import { fromHardenedPathPart, toHardenedPathPart } from '@trezor/crypto-utils';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';

const isSegwitPath = (path: number[] | undefined) =>
    Array.isArray(path) && path[0] === toHardenedPathPart(49);

const isBech32Path = (path: number[] | undefined) =>
    Array.isArray(path) && path[0] === toHardenedPathPart(84);

export const isTaprootPath = (path: number[] | undefined) =>
    Array.isArray(path) &&
    (path[0] === toHardenedPathPart(86) || path[0] === toHardenedPathPart(10025));

export const getAccountType = (path: number[] | undefined) => {
    if (isTaprootPath(path)) return 'p2tr';
    if (isBech32Path(path)) return 'p2wpkh';
    if (isSegwitPath(path)) return 'p2sh';

    return 'p2pkh';
};

/**
 * Guess script type by path. If not successful, return undefined and PAYTOADDRESS will be used (see default in protobuf)
 */
export const getScriptType = (
    path: number[] | undefined,
): PROTO.InternalInputScriptType | undefined => {
    if (!Array.isArray(path) || path.length < 1) return undefined;

    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const p0: number = path[0];
    const p1 = fromHardenedPathPart(p0);
    switch (p1) {
        case 44:
            return 'SPENDADDRESS';

        // https://github.com/bitcoin/bips/blob/master/bip-0048.mediawiki#script
        case 48: {
            if (path.length < 4) return undefined;

            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const p3raw: number = path[3];
            const p3 = fromHardenedPathPart(p3raw);

            switch (p3) {
                case 0:
                    return 'SPENDMULTISIG';
                case 1:
                    return 'SPENDP2SHWITNESS';
                case 2:
                    return 'SPENDWITNESS';
                default:
                    return undefined;
            }
        }
        case 49:
            return 'SPENDP2SHWITNESS';
        case 84:
            return 'SPENDWITNESS';
        // 10025 - SLIP-25 https://github.com/satoshilabs/slips/blob/master/slip-0025.md#public-key-derivation
        case 86:
        case 10025:
            return 'SPENDTAPROOT';
        default:
            return undefined;
    }
};

/**
 * Guess output script type by path. If not successful return undefined and PAYTOADDRESS will be used (see default in protobuf),
 */
export const getOutputScriptType = (path?: number[]): PROTO.ChangeOutputScriptType | undefined => {
    if (!Array.isArray(path) || path.length < 1) return undefined;

    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const pRaw: number = path[0];
    const p = fromHardenedPathPart(pRaw);

    switch (p) {
        case 44:
            return 'PAYTOADDRESS';

        // https://github.com/bitcoin/bips/blob/master/bip-0048.mediawiki#script
        case 48: {
            if (path.length < 4) return undefined;

            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const p3raw2: number = path[3];
            const p3 = fromHardenedPathPart(p3raw2);
            switch (p3) {
                case 0:
                    return 'PAYTOMULTISIG';
                case 1:
                    return 'PAYTOP2SHWITNESS';
                case 2:
                    return 'PAYTOWITNESS';

                default:
                    return undefined;
            }
        }

        case 49:
            return 'PAYTOP2SHWITNESS';
        case 84:
            return 'PAYTOWITNESS';
        // 10025 - SLIP-25 https://github.com/satoshilabs/slips/blob/master/slip-0025.md#public-key-derivation
        case 86:
        case 10025:
            return 'PAYTOTAPROOT';
        default:
            return undefined;
    }
};
