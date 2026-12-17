import { type AnalyticsDep, type EventInstance, events } from '@suite-common/analytics';
import {
    type TokenDefinition,
    type TokenDefinitionsRootState,
    selectCoinDefinitions,
} from '@suite-common/token-definitions';
import { getNetworkFeatures } from '@suite-common/wallet-config';
import { type Account, type GetTradedAccountKeysDep } from '@suite-common/wallet-types';
import { getAccountsWithSomeTransactionHistory } from '@suite-common/wallet-utils';

import {
    getStakingProvidersForAnalytics,
    hasAccountStakedForAnalytics,
} from '../staking/shared/stakingUtils';
import { getAccountAnalyticsTokenSymbols } from '../tokens/tokenUtils';

export const isAccountActiveForAnalytics = (account: Account) =>
    getAccountsWithSomeTransactionHistory([account]).length > 0 || !account.empty;

export const getAccountInfoAnalyticsPayload = (
    account: Account,
    tokenDefinitions: TokenDefinition | undefined,
    hasTraded: boolean,
): EventInstance<typeof events.accountsInfoEvent>['payload'] => ({
    network: account.symbol,
    accountType: account.accountType,
    index: account.index,
    hasStaked: hasAccountStakedForAnalytics(account),
    hasTraded,
    tokenSymbols: getAccountAnalyticsTokenSymbols(account, tokenDefinitions),
    stakingProviders: getStakingProvidersForAnalytics([account]),
});

export const reportAccountsInfo = (
    accounts: Account[],
    state: TokenDefinitionsRootState,
    services: AnalyticsDep & GetTradedAccountKeysDep,
) => {
    if (accounts.length === 0) return;

    const tradedAccountKeys = new Set(services.getTradedAccountKeys());

    accounts.forEach(account => {
        if (!isAccountActiveForAnalytics(account)) return;

        const tokenDefinitions = selectCoinDefinitions(state, account.symbol);
        // wait for token definitions before reporting, otherwise the account would be deduped with an
        // incorrect token list with phishing tokens could be reported
        const requiresTokenDefinitions = getNetworkFeatures(account.symbol).includes(
            'coin-definitions',
        );
        if (requiresTokenDefinitions && !tokenDefinitions?.data) return;

        services.analytics.report({
            type: events.accountsInfoEvent.name,
            payload: getAccountInfoAnalyticsPayload(
                account,
                tokenDefinitions,
                tradedAccountKeys.has(account.key),
            ),
        });
    });
};
