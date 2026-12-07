import { type Account, type TronResourceType } from '@suite-common/wallet-types';
import { getTronStakingInfo, sunToTrx } from '@suite-common/wallet-utils';
import {
    type TronAccountExtraData,
    type TronUnstakingBatch,
    type TronVote,
} from '@trezor/blockchain-link-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { getTronAccountResources, getTronResourceGain } from '@trezor/network-tron-suite-common';
import { BigNumber } from '@trezor/utils';

import { TRON_STAKING_CONTRACT_TYPES } from './tronStakingConstants';

export const isTronStakingTx = (transaction: WalletAccountTransaction) =>
    TRON_STAKING_CONTRACT_TYPES.some(type => type === transaction.tronSpecific?.contractType);

export const getTronStakingRewards = (account: Account): string => {
    const stakingInfo = getTronStakingInfo(account);
    if (!stakingInfo) return '0';

    return sunToTrx(stakingInfo.unclaimedReward, account.symbol);
};

const sumUnstakingBatchesSun = (
    account: Account,
    predicate: (batch: TronUnstakingBatch) => boolean,
): string => {
    const stakingInfo = getTronStakingInfo(account);
    if (!stakingInfo) return '0';

    const totalSun = stakingInfo.unstakingBatches.reduce(
        (acc, batch) => (predicate(batch) ? acc.plus(batch.amount) : acc),
        new BigNumber(0),
    );

    return sunToTrx(totalSun.toString(), account.symbol);
};

export const getTronWithdrawableBalance = (
    account: Account,
    nowSeconds: number = Date.now() / 1000,
): string => sumUnstakingBatchesSun(account, batch => batch.expireTime <= nowSeconds);

export const getTronVotes = (account?: Account): TronVote[] =>
    getTronStakingInfo(account)?.votes ?? [];

export const getResourceGain = (
    amount: string,
    resourceType: TronResourceType,
    resources: TronAccountExtraData | undefined,
): number | null =>
    resources === undefined
        ? null
        : getTronResourceGain({
              amountTrx: amount,
              resource: resourceType,
              resources: getTronAccountResources({
                  networkType: 'tron',
                  misc: { tronResources: resources },
              }),
          });
