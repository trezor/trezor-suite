import type { Branded } from '@trezor/type-utils';

/** A derivation path like `m/84'/0'/0'/0/3`, the same shape on every network of the Bitcoin module. */
export type BitcoinLikeDerivationPath = string & Branded<'BitcoinLikeDerivationPath'>;

const DERIVATION_PATH_PATTERN = /^m(\/\d+'?)+$/;

export const isBitcoinLikeDerivationPath = (value: string): value is BitcoinLikeDerivationPath =>
    DERIVATION_PATH_PATTERN.test(value);
