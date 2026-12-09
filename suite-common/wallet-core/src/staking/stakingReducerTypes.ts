import { type DeviceRootState } from '@suite-common/device';
import type { AccountKey, StakeFormState } from '@suite-common/wallet-types';
import type { PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import type { AccountVotingDelegation } from './cardano/cardanoStakingTypes';
import type { StakeDataState } from './stakingDataSlice';
import { type AccountsRootState } from '../accounts/accountsReducer';
import type { SerializedTx } from '../send/sendFormTypes';
import { type TransactionsRootState } from '../transactions/transactionsReducerTypes';

export interface StakeState {
    precomposedTx?: PrecomposedTransactionFinal;
    precomposedForm?: StakeFormState;
    accountKey?: AccountKey;
    serializedTx?: SerializedTx; // payload for TrezorBlockchain.pushTransaction
    resolvedEthereumNonce?: string; // EVM nonce resolved at signing time, shown in the review modal
    votingDelegation?: AccountVotingDelegation;
    data: StakeDataState;
}

export type StakeSliceRootState = {
    wallet: {
        stake: StakeState;
    };
};

export type StakeRootState = AccountsRootState &
    TransactionsRootState &
    DeviceRootState &
    StakeSliceRootState;
