import { createAction } from '@reduxjs/toolkit';

import { type AccountKey, type StakeFormState } from '@suite-common/wallet-types';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type AccountVotingDelegation } from './cardano/cardanoStakingTypes';

export const STAKE_MODULE_PREFIX = '@common/wallet-core/stake';

type RequestSignTransactionPayload = {
    formValues: StakeFormState;
    transactionInfo: PrecomposedTransactionFinal;
    accountKey: AccountKey;
};

type RequestPushTransactionPayload = {
    tx: string;
    symbol: NetworkSymbol;
};

const setAccountVotingDelegation = createAction(
    `${STAKE_MODULE_PREFIX}/setAccountVotingDelegation`,
    (payload: AccountVotingDelegation) => ({
        payload,
    }),
);

const clearAccountVotingDelegation = createAction(
    `${STAKE_MODULE_PREFIX}/clearAccountVotingDelegation`,
);

const requestSignTransaction = createAction(
    `${STAKE_MODULE_PREFIX}/requestSignTransaction`,
    (payload?: RequestSignTransactionPayload) => ({
        payload,
    }),
);

const requestPushTransaction = createAction(
    `${STAKE_MODULE_PREFIX}/requestPushTransaction`,
    (payload?: RequestPushTransactionPayload) => ({
        payload,
    }),
);

const setResolvedEthereumNonce = createAction(
    `${STAKE_MODULE_PREFIX}/setResolvedEthereumNonce`,
    (payload: string) => ({
        payload,
    }),
);

const dispose = createAction(`${STAKE_MODULE_PREFIX}/dispose`);

export const stakeActions = {
    requestSignTransaction,
    requestPushTransaction,
    setAccountVotingDelegation,
    clearAccountVotingDelegation,
    setResolvedEthereumNonce,
    dispose,
};
