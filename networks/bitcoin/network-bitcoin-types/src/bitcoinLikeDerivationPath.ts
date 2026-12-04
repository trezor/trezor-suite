import { String, type TypeError, brand, err, ok } from '@evolu/common';

const DERIVATION_PATH_PATTERN = /^m(\/\d+'?)+$/;

export type BitcoinLikeDerivationPathError = TypeError<'BitcoinLikeDerivationPath'>;

/** A derivation path like `m/84'/0'/0'/0/3`, the same shape on every network of the Bitcoin module. */
export const BitcoinLikeDerivationPath = brand(
    'BitcoinLikeDerivationPath',
    String,
    value =>
        DERIVATION_PATH_PATTERN.test(value)
            ? ok()
            : err<BitcoinLikeDerivationPathError>({ type: 'BitcoinLikeDerivationPath' }),
    () => 'The value is not a derivation path.',
);
export type BitcoinLikeDerivationPath = typeof BitcoinLikeDerivationPath.Output;
