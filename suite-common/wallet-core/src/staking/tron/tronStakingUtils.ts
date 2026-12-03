import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type Account,
    type SupportedTronNetworkSymbols,
    type TronResourceType,
    supportedTronNetworkSymbols,
} from '@suite-common/wallet-types';
import {
    getTronAccountTotalStakingBalance,
    getTronStakingInfo,
    sunToTrx,
} from '@suite-common/wallet-utils';
import {
    type TronAccountExtraData,
    type TronUnstakingBatch,
    type TronVote,
} from '@trezor/blockchain-link-types';
import { getFirmwareVersionArray } from '@trezor/device-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { getTronAccountResources, getTronResourceGain } from '@trezor/network-tron-suite-common';
import { BigNumber, isArrayMember, versionUtils } from '@trezor/utils';

import { TRON_STAKING_CONTRACT_TYPES } from './tronStakingConstants';

export function isSupportedTronStakingNetworkSymbol(
    symbol: NetworkSymbol,
): symbol is SupportedTronNetworkSymbols {
    return isArrayMember(symbol, supportedTronNetworkSymbols);
}

export const isTronClaimSupported = (device: TrezorDevice | undefined): boolean => {
    const firmware = getFirmwareVersionArray(device);

    if (firmware === null) {
        return false;
    }

    return versionUtils.isNewerOrEqual(firmware, [2, 12, 2]);
};

export const isTronStakingTx = (transaction: WalletAccountTransaction) =>
    TRON_STAKING_CONTRACT_TYPES.some(type => type === transaction.tronSpecific?.contractType);

export const isTronStakingActive = (account: Account | null): boolean => {
    const stakingInfo = getTronStakingInfo(account ?? undefined);
    if (!stakingInfo) return false;

    return new BigNumber(stakingInfo.stakedBalance).isGreaterThan(0);
};

export const getTronCryptoBalanceWithStaking = (account: Account): string => {
    const stakingBalance = getTronAccountTotalStakingBalance(account) ?? '0';

    return new BigNumber(account.formattedBalance).plus(stakingBalance).toString();
};

export const getTronStakingRewards = (account: Account): string => {
    const stakingInfo = getTronStakingInfo(account);
    if (!stakingInfo) return '0';

    return sunToTrx(stakingInfo.unclaimedReward, account.symbol);
};

export const TRON_REWARD_CLAIM_COOLDOWN_SECONDS = 24 * 60 * 60;

export const getTronRewardClaimCooldownEndsAt = (account: Account): number | null => {
    const stakingInfo = getTronStakingInfo(account);
    if (!stakingInfo?.latestWithdrawTime) return null;

    return stakingInfo.latestWithdrawTime + TRON_REWARD_CLAIM_COOLDOWN_SECONDS;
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

export const getTronUnstakingBalance = (account: Account): string =>
    sumUnstakingBatchesSun(account, () => true);

export const getTronUnstakingBatches = (account: Account): TronUnstakingBatch[] =>
    getTronStakingInfo(account)?.unstakingBatches.toSorted((a, b) => a.expireTime - b.expireTime) ??
    [];

export type TronPendingUnstakingBatch = {
    amount: string;
    expireTime: number;
};

type GetTronPendingUnstakingBatchesParams = {
    batches: TronUnstakingBatch[];
    symbol: NetworkSymbol;
    nowSeconds?: number;
};

export const getTronPendingUnstakingBatches = ({
    batches,
    symbol,
    nowSeconds = Date.now() / 1000,
}: GetTronPendingUnstakingBatchesParams): TronPendingUnstakingBatch[] =>
    batches
        .filter(batch => batch.expireTime > nowSeconds)
        .map(batch => ({ amount: sunToTrx(batch.amount, symbol), expireTime: batch.expireTime }));

export const getTronWithdrawableBalance = (
    account: Account,
    nowSeconds: number = Date.now() / 1000,
): string => sumUnstakingBatchesSun(account, batch => batch.expireTime <= nowSeconds);

export const getTronPendingUnstakeBalance = (
    account: Account,
    nowSeconds: number = Date.now() / 1000,
): string => sumUnstakingBatchesSun(account, batch => batch.expireTime > nowSeconds);

export const getTronVotes = (account?: Account): TronVote[] =>
    getTronStakingInfo(account)?.votes ?? [];

export const getTronTotalVotingPower = (account?: Account): string =>
    getTronStakingInfo(account)?.totalVotingPower ?? '0';

export const getTronAvailableVotingPower = (account?: Account): string =>
    getTronStakingInfo(account)?.availableVotingPower ?? '0';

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
