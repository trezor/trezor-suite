import {
    type NetworkType,
    STAKING_SYMBOLS,
    STAKING_TYPES,
    type StakingNetworkSymbol,
    type StakingNetworkType,
} from '@suite-common/wallet-config';
import { type Account, type FormState, type StakeFormState } from '@suite-common/wallet-types';
import { type TronAccountExtraData, type TronStakingInfo } from '@trezor/blockchain-link-types';
import { getTxStakeNameByDataHex } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, isArrayMember } from '@trezor/utils';

import { asAmountSubunit } from './AmountTypes';
import { subunitsToUnits } from './amountUtils';

// Low-level staking accessors required by generic wallet-utils modules
// (`accountUtils`, `reviewTransactionUtils`). Higher-level staking logic lives in
// `@suite-common/wallet-core/staking`, which may depend on these primitives, but
// `wallet-utils` cannot depend on `wallet-core`.

export const isStakingNetworkType = (type: NetworkType): type is StakingNetworkType =>
    isArrayMember(type, STAKING_TYPES);

export const isStakingSymbol = (
    symbol: NetworkSymbol,
): symbol is NetworkSymbol & StakingNetworkSymbol =>
    (STAKING_SYMBOLS as readonly string[]).includes(symbol);

export const sunToTrx = (sun: string, symbol: NetworkSymbol) =>
    subunitsToUnits({
        value: asAmountSubunit(new BigNumber(sun)),
        symbol,
    }).toString();

export const getTronResources = (account?: Account): TronAccountExtraData | undefined =>
    account?.networkType === 'tron' ? account.misc?.tronResources : undefined;

export const getTronStakingInfo = (account?: Account): TronStakingInfo | undefined =>
    getTronResources(account)?.stakingInfo;

const isStakeForm = (form: FormState | StakeFormState): form is StakeFormState =>
    'stakeType' in form;

export const getStakeType = (precomposedForm: FormState) =>
    isStakeForm(precomposedForm)
        ? precomposedForm.stakeType
        : getTxStakeNameByDataHex(precomposedForm.transactionData);
