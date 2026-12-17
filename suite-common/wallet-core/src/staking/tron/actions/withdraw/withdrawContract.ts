import { type Account, type FormState } from '@suite-common/wallet-types';
import * as tronUtils from '@trezor/network-tron/utils';
import { buildWithdrawExpireUnfreezeContract } from '@trezor/network-tron-suite-common';

export const buildWithdrawContract = (account: Account) => {
    const ownerHex = tronUtils.tronAddressToHex(account.descriptor);

    if (!ownerHex) {
        return null;
    }

    return buildWithdrawExpireUnfreezeContract({ ownerHex });
};

export const buildWithdrawReviewForm = (): FormState => ({
    outputs: [],
    feePerUnit: '0',
    feeLimit: '',
    options: ['broadcast'],
    tronStaking: { kind: 'withdraw' },
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
});
