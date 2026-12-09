import {
    type StakingAmount,
    type StakingOperation,
    type StakingPosition,
    type StakingPositionDetails,
    type StakingPositionWarningCode,
    type StakingProductDescriptor,
    type StakingProductId,
    getStakingPositionAmount,
    hasPendingStakingOperation,
    hasStakingPositionWarning,
    isStakingPositionActive,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    type AccountsRootState,
    type FiatRatesRootState,
    type TransactionsRootState,
    type WalletSettingsRootState,
    selectAccountByKey,
    selectAccountTransactions,
    selectAreAllAccountTransactionsLoaded,
    selectBaseCurrency,
    selectCurrentFiatRateByKey,
} from '@suite-common/wallet-core';
import type { AccountKey, BaseCurrencyAmount } from '@suite-common/wallet-types';
import {
    getAccountBalanceWithStaking,
    getFiatRateKey,
    isPositiveBalance,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import {
    createWeakMapSelector,
    returnStableArrayIfEmpty,
    weakMapMemoize,
} from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import type { StakingRootState } from './stakingReducer';
import {
    selectStakingAccountAmountOutsideBalance,
    selectStakingPositionsByAccount,
    selectStakingProductDescriptors,
} from './stakingSelectors';
import { formatStakingAmount } from '../utils/formatStakingAmount';
import {
    type StakingPositionDetailsOfKind,
    getStakingPositionDetails,
} from '../utils/getStakingPositionDetails';
import { isStakingPositionDelegatedOutside } from '../utils/isStakingPositionDelegatedOutside';

export type StakingPositionEntry = {
    accountKey: AccountKey;
    position: StakingPosition;
    descriptor: StakingProductDescriptor;
};

export type StakingPositionNotice =
    | { kind: 'outdated-provider' }
    | { kind: 'no-stake-pool' }
    | { kind: 'external-provider' }
    | { kind: 'votes-left'; count: string };

export type StakingAccountFiatRootState = StakingRootState &
    AccountsRootState &
    FiatRatesRootState &
    WalletSettingsRootState;

const createStakingPositionEntry = weakMapMemoize(
    (
        accountKey: AccountKey,
        position: StakingPosition,
        descriptor: StakingProductDescriptor,
    ): StakingPositionEntry => ({ accountKey, position, descriptor }),
);

const createStableEntries = weakMapMemoize((...entries: StakingPositionEntry[]) => entries);

const selectAccountKeyParam = (_state: StakingRootState, accountKey: AccountKey) => accountKey;

export const selectStakingPositionEntriesByAccount = createWeakMapSelector(
    [selectStakingProductDescriptors, selectStakingPositionsByAccount, selectAccountKeyParam],
    (descriptors, positions, accountKey): readonly StakingPositionEntry[] =>
        returnStableArrayIfEmpty(
            createStableEntries(
                ...descriptors.flatMap(descriptor => {
                    const position = positions.find(
                        candidate => candidate.productId === descriptor.id,
                    );

                    if (position === undefined) return [];

                    const positionEntry = createStakingPositionEntry(
                        accountKey,
                        position,
                        descriptor,
                    );

                    return [positionEntry];
                }),
            ),
        ),
);

export const selectCountedStakingPositionEntriesByAccount = createWeakMapSelector(
    [selectStakingPositionEntriesByAccount],
    (entries): readonly StakingPositionEntry[] =>
        returnStableArrayIfEmpty(
            createStableEntries(
                ...entries.filter(({ descriptor }) => descriptor.isCountedInAccountTotals),
            ),
        ),
);

// With today's catalog an account has at most one counted position.
export const selectStakingAccountPositionEntry = (
    state: StakingRootState,
    accountKey: AccountKey,
): StakingPositionEntry | null =>
    selectCountedStakingPositionEntriesByAccount(state, accountKey)[0] ?? null;

const isStakingPositionWithoutPool = (position: StakingPosition): boolean =>
    hasStakingPositionWarning(position, 'no-stake-pool') &&
    !hasPendingStakingOperation(position, 'stake');

export const getStakingPositionNotice = (
    entry: StakingPositionEntry | null,
): StakingPositionNotice | null => {
    if (entry === null) return null;

    const { position, descriptor } = entry;

    if (hasStakingPositionWarning(position, 'outdated-provider')) {
        return { kind: 'outdated-provider' };
    }

    if (isStakingPositionWithoutPool(position)) {
        return { kind: 'no-stake-pool' };
    }

    if (isStakingPositionDelegatedOutside(entry)) {
        return { kind: 'external-provider' };
    }

    const { details } = position;
    if (details?.kind === 'tron-staking' && isPositiveBalance(details.unallocatedVotingPower)) {
        return {
            kind: 'votes-left',
            count: formatStakingAmount({
                amount: details.unallocatedVotingPower,
                networkSymbol: descriptor.networkSymbol,
            }),
        };
    }

    return null;
};

export const selectStakingAccountNotice = createWeakMapSelector(
    [selectStakingAccountPositionEntry],
    getStakingPositionNotice,
);

export const selectStakingAccountPositionDetails = <TKind extends StakingPositionDetails['kind']>(
    state: StakingRootState,
    accountKey: AccountKey,
    kind: TKind,
): StakingPositionDetailsOfKind<TKind> | null =>
    getStakingPositionDetails(
        selectStakingAccountPositionEntry(state, accountKey)?.position ?? null,
        kind,
    );

export const selectIsStakingAccountActive = (
    state: StakingRootState,
    accountKey: AccountKey,
): boolean =>
    selectCountedStakingPositionEntriesByAccount(state, accountKey).some(({ position }) =>
        isStakingPositionActive(position),
    );

// Without an operation, any pending staking transaction of the counted positions counts.
export const selectIsStakingOperationPending = (
    state: StakingRootState,
    accountKey: AccountKey,
    operation?: StakingOperation,
): boolean =>
    selectCountedStakingPositionEntriesByAccount(state, accountKey).some(({ position }) =>
        hasPendingStakingOperation(position, operation),
    );

// Locked stake is held outside the account balance; liquid stake is the balance itself.
export const selectStakingAccountLockup = (
    state: StakingRootState,
    accountKey: AccountKey,
): StakingPosition['lockup'] | null =>
    selectStakingAccountPositionEntry(state, accountKey)?.position.lockup ?? null;

export const selectStakingAccountAmount = (
    state: StakingRootState,
    accountKey: AccountKey,
): StakingAmount =>
    stakingAmountSchema.parse(
        selectCountedStakingPositionEntriesByAccount(state, accountKey)
            .reduce(
                (sum, { position }) => sum.plus(getStakingPositionAmount(position)),
                new BigNumber(0),
            )
            .toFixed(0),
    );

// What the account stakes outside of Suite: its positions in the products that count in no
// account total, such as the Solana stake with validators Suite does not offer.
export const selectStakingAccountAmountStakedElsewhere = (
    state: StakingRootState,
    accountKey: AccountKey,
): StakingAmount =>
    stakingAmountSchema.parse(
        selectStakingPositionEntriesByAccount(state, accountKey)
            .filter(({ descriptor }) => !descriptor.isCountedInAccountTotals)
            .reduce(
                (sum, { position }) => sum.plus(getStakingPositionAmount(position)),
                new BigNumber(0),
            )
            .toFixed(0),
    );

export const selectHasStakingAccountWarning = (
    state: StakingRootState,
    accountKey: AccountKey,
    code: StakingPositionWarningCode,
): boolean =>
    selectCountedStakingPositionEntriesByAccount(state, accountKey).some(({ position }) =>
        hasStakingPositionWarning(position, code),
    );

const selectAccountSymbolParam = (
    state: AccountsRootState,
    accountKey: AccountKey,
): NetworkSymbol | null => selectAccountByKey(state, accountKey)?.symbol ?? null;

const selectStakingAccountFiatRate = (
    state: AccountsRootState & FiatRatesRootState & WalletSettingsRootState,
    accountKey: AccountKey,
): number | null => {
    const symbol = selectAccountSymbolParam(state, accountKey);

    if (symbol === null) return null;

    const baseCurrency = selectBaseCurrency(state);

    const fiatRateKey = getFiatRateKey(symbol, baseCurrency);
    const currentFiatRate = selectCurrentFiatRateByKey(state, fiatRateKey);

    return currentFiatRate?.rate ?? null;
};

export const selectStakingAccountFiatAmount = createWeakMapSelector(
    [
        selectAccountSymbolParam,
        selectStakingAccountFiatRate,
        selectStakingAccountAmountOutsideBalance,
    ],
    (symbol, rate, amountOutsideBalance): BaseCurrencyAmount | null => {
        if (symbol === null || rate === null) {
            return null;
        }

        const amount = formatStakingAmount({ amount: amountOutsideBalance, networkSymbol: symbol });

        return toFiatCurrency({ amount, rate });
    },
);

/** The account's coin balance with what is staked outside of it counted in. */
export const selectAccountCryptoBalanceWithStaking = createWeakMapSelector(
    [
        (state: StakingRootState & AccountsRootState, accountKey: AccountKey) =>
            selectAccountByKey(state, accountKey),
        selectStakingAccountAmountOutsideBalance,
    ],
    (account, stakingBalance): string =>
        account ? getAccountBalanceWithStaking({ account, stakingBalance }) : '0',
);

const selectStakingPositionTransactionEntries = (
    state: StakingRootState,
    accountKey: AccountKey,
    productId: StakingProductId,
) => state.earn.staking.transactions[accountKey]?.[productId] ?? null;

// The staking transactions of an account in a product as the account holds them: the product
// names them by id, and the account lists them in its own order. The history is the product's,
// not the account's, since an account can stake in two products of a network that read different
// transactions, as Ethereum with Everstake and Lido. It outlives a position the account closed,
// so the page keeps it after a full exit.
export const selectStakingPositionTransactions = createWeakMapSelector(
    [
        (state: StakingRootState & TransactionsRootState, accountKey: AccountKey) =>
            selectAccountTransactions(state, accountKey),
        selectStakingPositionTransactionEntries,
    ],
    (accountTransactions, stakingTransactions): WalletAccountTransaction[] => {
        if (stakingTransactions === null) {
            return returnStableArrayIfEmpty([]);
        }

        const txids = new Set(stakingTransactions.map(({ txid }) => txid));

        return returnStableArrayIfEmpty(accountTransactions.filter(({ txid }) => txids.has(txid)));
    },
);

// An account known never to have staked: its whole history is loaded, as far as the backend
// reports it, and it holds no position and no staking transaction in any product. While the
// history loads, the account may have staked before, so it is not known.
export const selectHasAccountNeverStaked = (
    state: StakingRootState & TransactionsRootState & AccountsRootState,
    accountKey: AccountKey,
): boolean =>
    selectAreAllAccountTransactionsLoaded(state, accountKey) &&
    selectStakingPositionsByAccount(state, accountKey).length === 0 &&
    Object.values(state.earn.staking.transactions[accountKey] ?? {}).every(
        transactions => transactions === undefined || transactions.length === 0,
    );
