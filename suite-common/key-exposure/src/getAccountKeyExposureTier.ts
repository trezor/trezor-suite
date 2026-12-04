import { type Account } from '@suite-common/wallet-types';
import { getBip43Type } from '@suite-common/wallet-utils';

import { type AccountKeyExposureTier } from './keyExposureTypes';

/**
 * Tells whether the account's script type keeps the public key hashed until the address is spent
 * from, publishes it with every funded output, or cannot be determined.
 *
 * An unrecognised derivation path resolves to `unknown` rather than to the reassuring answer: this
 * drives a security claim, so a purpose we have never seen must not be reported as protected.
 */
export const getAccountKeyExposureTier = (account: Account): AccountKeyExposureTier => {
    // Taproot and coinjoin accounts commit to a tweaked public key directly rather than to its
    // hash, so the key is on chain as soon as an output is funded. Moving coins to another address
    // of the same account therefore changes nothing.
    if (account.accountType === 'taproot' || account.accountType === 'coinjoin') {
        return 'key-visible';
    }

    switch (getBip43Type(account.path)) {
        case 'bip86':
        case 'slip25':
            return 'key-visible';
        case 'bip84':
        case 'bip49':
        case 'bip44':
            return 'hash-protected';
        case 'shelley':
        case 'unknown':
            return 'unknown';
    }
};
