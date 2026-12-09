import type { Network } from '@trezor/network-module-suite-common-types';
import { type BigNumber } from '@trezor/utils';

import { type Account } from './account';
import { type ExcludedUtxos, type FeeInfo } from './transaction';

export type StakingLimits = {
    MIN_AMOUNT_FOR_STAKING: BigNumber;
    MAX_AMOUNT_FOR_STAKING: BigNumber;
    MIN_FOR_WITHDRAWALS: BigNumber;
    MIN_BALANCE_FOR_FEE_BUFFER: BigNumber;
    MIN_BALANCE_FOR_STAKING: BigNumber;
    MIN_AMOUNT_FOR_STAKING_DASHBOARD: BigNumber;
};

// TODO: is this still needed?
export interface ComposeActionContext {
    account: Account;
    network: Network;
    feeInfo: FeeInfo;
    excludedUtxos?: ExcludedUtxos;
    prison?: Record<string, unknown>;
    feeEstimationRecipient?: string;
    // Treat the recipient as an account that does not exist yet, without asking the backend.
    // Set by flows that always pay a freshly created address, such as a trading partner's
    // per-trade deposit address.
    assumeNewAccount?: boolean;
}
