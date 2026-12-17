import { getNetwork } from '@suite-common/wallet-config';
import { type Account, type FormState, type TronResourceType } from '@suite-common/wallet-types';
import { asAmountUnit, unitsToSubunits } from '@suite-common/wallet-utils';
import * as tronUtils from '@trezor/network-tron/utils';
import { buildFreezeBalanceV2Contract } from '@trezor/network-tron-suite-common';
import { BigNumber } from '@trezor/utils';

export const buildFreezeContract = (
    account: Account,
    amount: string,
    resourceType: TronResourceType,
) => {
    const ownerHex = tronUtils.tronAddressToHex(account.descriptor);

    if (!ownerHex) {
        return null;
    }

    const balance = unitsToSubunits({
        value: asAmountUnit(new BigNumber(amount)),
        decimals: getNetwork(account.symbol).decimals,
    }).toNumber();

    return buildFreezeBalanceV2Contract({
        ownerHex,
        balance,
        resourceType,
    });
};

export const buildFreezeReviewForm = (resourceType: TronResourceType): FormState => ({
    outputs: [],
    feePerUnit: '0',
    feeLimit: '',
    options: ['broadcast'],
    tronStaking: { kind: 'freeze', resource: resourceType },
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
});
