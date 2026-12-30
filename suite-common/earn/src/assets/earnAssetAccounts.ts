import { getYieldDepositableBalance } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getContractAddressForNetworkSymbol } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

import { type EarnOpportunity } from './earnAssets';

export type EarnOpportunityAccount = {
    account: Account;
    /** What the account could put in, in units of the asset; '0' below the product's minimum. */
    availableAmount: string;
    hasPosition: boolean;
};

const getTokenBalance = (account: Account, tokenAddress: string | undefined) =>
    tokenAddress === undefined
        ? undefined
        : account.tokens?.find(
              ({ contract }) =>
                  getContractAddressForNetworkSymbol(account.symbol, contract) ===
                  getContractAddressForNetworkSymbol(account.symbol, tokenAddress),
          )?.balance;

const getAvailableAmount = (opportunity: EarnOpportunity, account: Account): string => {
    if (opportunity.kind === 'staking') {
        const { minStakeAmountForDashboard } = opportunity.descriptor.limits;

        return new BigNumber(account.availableBalance).gte(minStakeAmountForDashboard)
            ? account.formattedBalance
            : '0';
    }

    const { token } = opportunity.vault;

    return getYieldDepositableBalance({
        networkSymbol: account.symbol,
        nativeFormattedBalance: account.formattedBalance,
        vaultTokenAddress: token.address,
        matchedTokenBalance: getTokenBalance(account, token.address),
    });
};

type GetEarnOpportunityAccountsParams = {
    opportunity: EarnOpportunity;
    accounts: readonly Account[];
    /** Accounts with a staking position, whatever the network. */
    stakedAccountKeys: ReadonlySet<string>;
};

/** Accounts the opportunity can be opened with: a position first, then what holds the most. */
export const getEarnOpportunityAccounts = ({
    opportunity,
    accounts,
    stakedAccountKeys,
}: GetEarnOpportunityAccountsParams): readonly EarnOpportunityAccount[] =>
    accounts
        .filter(account => account.symbol === opportunity.networkSymbol)
        .map(account => ({
            account,
            availableAmount: getAvailableAmount(opportunity, account),
            hasPosition:
                opportunity.kind === 'staking'
                    ? stakedAccountKeys.has(account.key)
                    : new BigNumber(
                          getTokenBalance(account, opportunity.vault.outputToken?.address) ?? '0',
                      ).gt(0),
        }))
        .toSorted(
            (a, b) =>
                Number(b.hasPosition) - Number(a.hasPosition) ||
                new BigNumber(b.availableAmount).comparedTo(a.availableAmount) ||
                0,
        );
