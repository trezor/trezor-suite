import {
    getStakingProviderByCardanoPoolId,
    getStakingProviderByEthereumPoolName,
    getStakingProviderBySolanaVoterPubkey,
    getStakingProviderByTronSrAddress,
} from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { getTronStakingInfo } from '@suite-common/wallet-utils';
import { type SolanaStakingAccount, type StakingPool } from '@trezor/blockchain-link-types';
import { BigNumber, unique } from '@trezor/utils';

// The staking attributes of the accounts/info event, read from the account data as the legacy
// read side did. The payload is built inside the account thunk, where positions cannot be read,
// so this stays until the analytics call moves out of wallet-core (P4.6). Nothing else may call
// these; the read side answers whether an account stakes from its positions.

const UNKNOWN_PROVIDER = 'unknown';
const EVERSTAKE_POOL_NAME = 'Everstake';

type DelegatedSolanaStakingAccount = SolanaStakingAccount & { voterPubkey: string };

const isPositive = (amount: string | undefined) => new BigNumber(amount ?? '0').gt(0);

const getSolanaStakingAccounts = (account: Account): SolanaStakingAccount[] =>
    account.networkType === 'solana'
        ? [
              ...(account.misc?.solStakingAccounts ?? []),
              ...(account.misc?.solExternalStakingAccounts ?? []),
          ]
        : [];

// The current balances of the Everstake pool: a deposit that was withdrawn in full no longer
// counts, and the claimable amount is part of the withdraw total.
const hasEthereumPoolBalance = (pool: StakingPool) =>
    isPositive(pool.autocompoundBalance) ||
    isPositive(pool.pendingBalance) ||
    isPositive(pool.pendingDepositedBalance) ||
    isPositive(pool.withdrawTotalAmount);

export const hasAccountStakedForAnalytics = (account: Account): boolean => {
    switch (account.networkType) {
        case 'ethereum': {
            const pool = account.misc?.stakingPools?.find(
                ({ name }) => name === EVERSTAKE_POOL_NAME,
            );

            return pool !== undefined && hasEthereumPoolBalance(pool);
        }
        case 'solana':
            return getSolanaStakingAccounts(account).some(({ stake }) => isPositive(stake));
        case 'cardano':
            return !!account.misc?.staking?.isActive && isPositive(account.balance);
        case 'tron':
            return isPositive(getTronStakingInfo(account)?.stakedBalance);
        default:
            return false;
    }
};

const getProviderIds = <T>(
    items: readonly T[],
    getProvider: (item: T) => { id: string } | undefined,
): string[] => items.map(item => getProvider(item)?.id ?? UNKNOWN_PROVIDER);

export const getStakingProvidersForAnalytics = (account: Account): string[] => {
    if (!hasAccountStakedForAnalytics(account)) return [];

    const getProviders = (): string[] => {
        switch (account.networkType) {
            case 'ethereum':
                return getProviderIds(account.misc?.stakingPools ?? [], pool =>
                    getStakingProviderByEthereumPoolName(pool.name),
                );
            case 'solana':
                return getProviderIds(
                    getSolanaStakingAccounts(account).filter(
                        (stakingAccount): stakingAccount is DelegatedSolanaStakingAccount =>
                            !!stakingAccount.voterPubkey && isPositive(stakingAccount.stake),
                    ),
                    ({ voterPubkey }) => getStakingProviderBySolanaVoterPubkey(voterPubkey),
                );
            case 'cardano': {
                const poolId = account.misc?.staking?.poolId;

                return poolId ? getProviderIds([poolId], getStakingProviderByCardanoPoolId) : [];
            }
            case 'tron':
                return getProviderIds(getTronStakingInfo(account)?.votes ?? [], ({ address }) =>
                    getStakingProviderByTronSrAddress(address),
                );
            default:
                return [];
        }
    };

    return unique(getProviders());
};
