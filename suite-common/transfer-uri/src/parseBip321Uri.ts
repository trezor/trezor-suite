import { asProtocol } from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { type BipTransferUriInfo, type TransferUriError } from './transferUtils';

const DECIMAL_REGEXP = /^(?:\d+(?:\.\d+)?|\.\d+)$/;
const SINGLE_VALUE_PARAMS = ['amount', 'label', 'message', 'spl-token'] as const;

const removeLeadingTrailingSlashes = (text: string) => text.replace(/^\/{0,2}|\/$/g, '');

/**
 * Extracts BIP-321 / BIP-21 fields from an already-parsed, scheme-validated URL. Solana Pay links
 * have the same shape and can name a token in `spl-token`.
 * The URI/scheme validation is done upstream by `parseTransferUri`.
 * @see https://github.com/bitcoin/bips/blob/master/bip-0321.mediawiki
 * @see https://github.com/bitcoin/bips/blob/master/bip-0021.mediawiki
 * @see https://docs.solanapay.com/spec
 */
export const parseBip321Uri = (uri: URL): Result<BipTransferUriInfo, TransferUriError> => {
    const { protocol, pathname, host, searchParams } = uri;
    const scheme = asProtocol(protocol.slice(0, -1));

    const address = removeLeadingTrailingSlashes(pathname) || removeLeadingTrailingSlashes(host);
    if (!address) return err({ type: 'MISSING_ADDRESS' });

    // BIP-321: a recognized parameter must not appear more than once — treat it as a malformed URI.
    const hasDuplicateParam = SINGLE_VALUE_PARAMS.some(
        param => searchParams.getAll(param).length > 1,
    );
    if (hasDuplicateParam) return err({ type: 'INVALID_URI' });

    const token = searchParams.get('spl-token') ?? undefined;
    const amount = searchParams.get('amount') ?? undefined;
    // Without the amount or the token, the rest would combine with what the form already holds.
    const isAmountValid =
        amount === undefined || (DECIMAL_REGEXP.test(amount) && Number(amount) > 0);
    if (token === '' || !isAmountValid) return err({ type: 'INVALID_URI' });

    return ok({
        format: 'bip321',
        scheme,
        address,
        token,
        amount,
        label: searchParams.get('label') ?? undefined,
        message: searchParams.get('message') ?? undefined,
    });
};
