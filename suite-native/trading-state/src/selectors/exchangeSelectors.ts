import {
    EMPTY_GROUPED_EXCHANGE_QUOTES_BY_RATE_TYPE,
    type GroupedExchangeQuotesByRateType,
    selectTradingExchangeAccountKey,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeReceiveAddress,
} from '@suite-common/trading';
import { selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { type FeatureFlagsRootState } from '@suite-native/feature-flags';
import { getReceiveAccountFromAccountAndAddressString } from '@suite-native/trading-atoms';

import { type TradingRootState, createMemoizedSelectorWithAccounts } from '../reducers';

export type { GroupedExchangeQuotesByRateType };
export { EMPTY_GROUPED_EXCHANGE_QUOTES_BY_RATE_TYPE };

export type TradingWithFeatureFlagsRootState = TradingRootState & FeatureFlagsRootState;

export const selectExchangeFlowApprovalStatus = (state: TradingRootState) =>
    state.wallet.trading.exchangeFlowApprovalStatus;

const findAccountByKey = (accounts: Account[], accountKey: string | undefined) => {
    if (!accountKey) return undefined;

    return accounts.find(a => a.key === accountKey);
};

export const selectExchangeSelectedSendAccount = createMemoizedSelectorWithAccounts(
    [selectAccounts, selectTradingExchangeAccountKey],
    findAccountByKey,
);

export const selectExchangeSelectedReceiveAccount = createMemoizedSelectorWithAccounts(
    [selectAccounts, selectTradingExchangeReceiveAccountKey, selectTradingExchangeReceiveAddress],
    (accounts, accountKey, receiveAddress) => {
        const account = findAccountByKey(accounts, accountKey);

        return account
            ? getReceiveAccountFromAccountAndAddressString(account, receiveAddress)
            : undefined;
    },
);
