import { type Account, type FormState } from '@suite-common/wallet-types';
import * as tronUtils from '@trezor/network-tron/utils';
import { buildWithdrawBalanceContract } from '@trezor/network-tron-suite-common';

export const buildClaimContract = (account: Account) => {
    const ownerHex = tronUtils.tronAddressToHex(account.descriptor);

    if (!ownerHex) {
        return null;
    }

    return buildWithdrawBalanceContract({ ownerHex });
};

export const buildClaimReviewForm = (): FormState => ({
    outputs: [],
    feePerUnit: '0',
    feeLimit: '',
    options: ['broadcast'],
    tronStaking: { kind: 'claim' },
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
});
