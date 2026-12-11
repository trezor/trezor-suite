// origin: https://github.com/trezor/connect/blob/develop/src/js/utils/pathUtils.js
// TODO: There might be other issues with side-effects https://github.com/trezor/trezor-suite/issues/15559
import {
    HD_HARDENED_PATH_PART,
    fromHardenedPathPart,
    getHDPath as parseHDPath,
} from '@trezor/crypto-utils';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import { ERRORS } from '../constants';
import type { CoinInfo } from '../types/coinInfo';
import type { DerivationPath, ProtoWithDerivationPath } from '../types/params';

export const getSlip44ByPath = (path: number[]) => {
    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const slip44: number = path[1];

    return fromHardenedPathPart(slip44);
};

const PATH_NOT_VALID = ERRORS.TypedError('Method_InvalidParameter', 'Not a valid path');
const PATH_NEGATIVE_VALUES = ERRORS.TypedError(
    'Method_InvalidParameter',
    'Path cannot contain negative values',
);

export const getHDPath = (path: string): number[] => {
    const result = parseHDPath(path);

    if (result.success) {
        return result.payload;
    }

    if (result.error.type === 'PATH_NEGATIVE_VALUES') {
        throw PATH_NEGATIVE_VALUES;
    }

    throw PATH_NOT_VALID;
};

export const validatePath = (path: DerivationPath, length = 0, base = false): number[] => {
    let valid: number[] | undefined;
    if (typeof path === 'string') {
        valid = getHDPath(path);
    } else if (Array.isArray(path)) {
        valid = path.map(p => {
            if (Number.isNaN(p)) {
                throw PATH_NOT_VALID;
            } else if (p < 0) {
                throw PATH_NEGATIVE_VALUES;
            }

            return p;
        });
    }
    if (!valid) throw PATH_NOT_VALID;
    if (length > 0 && valid.length < length) throw PATH_NOT_VALID;

    return base ? valid.splice(0, 3) : valid;
};

export const getSerializedPath = (path: number[]) =>
    `m/${path
        .map(i => {
            const s = (i & ~HD_HARDENED_PATH_PART).toString();
            if (i & HD_HARDENED_PATH_PART) {
                return `${s}'`;
            }

            return s;
        })
        .join('/')}`;

export function fixPath(utxo: ProtoWithDerivationPath<PROTO.TxInputType>): PROTO.TxInputType;
export function fixPath(utxo: ProtoWithDerivationPath<PROTO.TxOutputType>): PROTO.TxOutputType;
export function fixPath(
    utxo: ProtoWithDerivationPath<PROTO.TxInputType> | ProtoWithDerivationPath<PROTO.TxOutputType>,
): PROTO.TxInputType | PROTO.TxOutputType {
    // make sure bip32 indices are unsigned
    if (utxo.address_n && Array.isArray(utxo.address_n)) {
        utxo.address_n = utxo.address_n.map(i => i >>> 0);
    }
    // make sure that address_n is an array
    if (utxo.address_n && typeof utxo.address_n === 'string') {
        utxo.address_n = getHDPath(utxo.address_n);
    }

    return utxo as PROTO.TxInputType | PROTO.TxOutputType;
}

export const getLabel = (label: string, coinInfo?: CoinInfo) => {
    if (coinInfo) {
        return label.replace('#NETWORK', coinInfo.label);
    }

    return label.replace('#NETWORK', '');
};
