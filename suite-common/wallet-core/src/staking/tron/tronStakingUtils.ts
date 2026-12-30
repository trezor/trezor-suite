import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { TRON_STAKING_CONTRACT_TYPES } from './tronStakingConstants';

export const isTronStakingTx = (transaction: WalletAccountTransaction) =>
    TRON_STAKING_CONTRACT_TYPES.some(type => type === transaction.tronSpecific?.contractType);
