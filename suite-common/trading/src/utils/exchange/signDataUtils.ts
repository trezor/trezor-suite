import { type Account } from '@suite-common/wallet-types';

import { getUnusedAddressFromAccount } from '../../utils';

export const getSignerAddress = (sendAccount?: Account) => {
    if (!sendAccount) {
        return undefined;
    }

    try {
        return getUnusedAddressFromAccount(sendAccount).address;
    } catch {
        return undefined;
    }
};
