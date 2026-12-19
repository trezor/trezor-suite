import {
    type StakingRootState,
    selectAccountCryptoBalanceWithStaking,
    selectStakingAccountAmountOutsideBalance,
} from '@suite-common/earn-staking';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import {
    type AccountsRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectAccountByKey,
    selectAccountTokens,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectEvmAccountFailedNetworks,
    selectEvmAccountMembers,
} from '@suite-common/wallet-core';
import {
    type AccountKey,
    type BaseCurrencyAmount,
    areBaseCurrencyAmountsEqual,
    asBaseCurrencyAmount,
} from '@suite-common/wallet-types';
import {
    BASE_CURRENCY_ZERO,
    getAccountFiatBalance,
    getFiatRateKey,
    getTokenFiatBalance,
    isPositiveBalance,
    sumFiatValues,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import { createWeakMapSelector, weakMapMemoize } from '@trezor/redux-utils';

import { type AssetTableState } from './homeAssetTableSelectors';

export type AccountFiatBalanceRootState = AccountsRootState &
    FiatRatesRootState &
    WalletSettingsRootState &
    TokenDefinitionsRootState &
    StakingRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<AccountFiatBalanceRootState>();

/** What the account is worth: its coin with its stake counted in, and the tokens it shows. */
export const selectAccountFiatBalance = createMemoizedSelector(
    [
        selectCurrentFiatRates,
        selectAccountByKey,
        selectAccountTokens,
        selectBaseCurrency,
        selectStakingAccountAmountOutsideBalance,
        (_, _accountKey: AccountKey, shouldIncludeTokens?: boolean) => shouldIncludeTokens ?? true,
    ],
    (fiatRates, account, tokenCategories, localCurrency, stakingBalance, shouldIncludeTokens) => {
        if (!account) {
            return BASE_CURRENCY_ZERO;
        }

        const totalBalance = getAccountFiatBalance({
            account: { ...account, tokens: tokenCategories?.shownWithBalance ?? [] },
            rates: fiatRates,
            baseCurrencyCode: localCurrency,
            stakingBalance,
            shouldIncludeTokens,
        });

        return totalBalance ? asBaseCurrencyAmount(totalBalance) : BASE_CURRENCY_ZERO;
    },
    {
        memoizeOptions: {
            // Accounts and fiat rates churn on every sync; keep the previous BigNumber reference
            // when the amount is unchanged so useSelector consumers don't rerender.
            resultEqualityCheck: areBaseCurrencyAmountsEqual,
        },
    },
);

type MemberFiatValues = (BaseCurrencyAmount | null)[];

const selectMemberFiatValues = createMemoizedSelector(
    [
        selectAccountByKey,
        selectAccountTokens,
        selectAccountCryptoBalanceWithStaking,
        selectCurrentFiatRates,
        selectBaseCurrency,
    ],
    (account, tokens, amount, rates, baseCurrencyCode) => {
        if (!account) return [];

        const values = (tokens?.shownWithBalance ?? []).map(token =>
            getTokenFiatBalance({ accountSymbol: account.symbol, token, baseCurrencyCode, rates }),
        );

        // An empty network needs no rate and cannot make an unpriced account worth zero.
        if (isPositiveBalance(amount)) {
            const rate = rates?.[getFiatRateKey(account.symbol, baseCurrencyCode)]?.rate;
            values.push(toFiatCurrency({ amount, rate }));
        }

        return values;
    },
    {
        memoizeOptions: {
            resultEqualityCheck: (previous: MemberFiatValues, next: MemberFiatValues) =>
                previous.length === next.length &&
                previous.every((amount, index) =>
                    areBaseCurrencyAmountsEqual(amount ?? undefined, next[index] ?? undefined),
                ),
        },
    },
);

const sumMemberBalances = weakMapMemoize((...members: MemberFiatValues[]) => {
    const values = members.flat();
    const total = values.length ? sumFiatValues(values) : BASE_CURRENCY_ZERO;

    return {
        assetCount: values.length,
        fiatValue: total && asBaseCurrencyAmount(total),
        isApproximate: total !== null && values.includes(null),
    };
});

export const selectEvmAccountFiatBalance = createWeakMapSelector.withTypes<AssetTableState>()(
    [
        (state: AssetTableState, accountKey: AccountKey) =>
            sumMemberBalances(
                ...selectEvmAccountMembers(state, accountKey).map(member =>
                    selectMemberFiatValues(state, member.key),
                ),
            ),
        selectEvmAccountFailedNetworks,
    ],
    (balance, failedNetworks) => ({
        ...balance,
        isApproximate:
            balance.isApproximate || (balance.fiatValue !== null && failedNetworks.length > 0),
    }),
);
