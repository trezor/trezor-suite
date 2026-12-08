import { type HiddenAccountsRootState, selectAccountsWithoutHidden } from '@suite/account';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import {
    type TradingFormAccountRootState,
    type TradingType,
    getTradingFormAccount,
    isAccountEligibleForTrade,
    selectPreferredTradingAccount,
    selectTradingFormAccount,
    selectTradingPrefilledFromAccount,
} from '@suite-common/trading';
import { selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

type ShownTradingFormAccountState = TradingFormAccountRootState & HiddenAccountsRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<ShownTradingFormAccountState>();

/**
 * The account the trading form starts with, preferring a shown account the user can trade from.
 *
 * The form stores the account it picks, which `selectTradingFormAccount` (and so the send account
 * every trading flow uses) then keeps: while it is eligible, or, when no account of the default
 * network is, as long as it is of that network. So the pick is, in order:
 * - the shown account, when it is eligible,
 * - `selectTradingFormAccount`'s own pick, when it is eligible (a hidden account the user chose),
 * - otherwise the shown account, so a hidden account does not become the default only because
 *   no account can trade.
 */
export const selectShownTradingFormAccount = createMemoizedSelector(
    [
        (state: ShownTradingFormAccountState) =>
            selectAccountsWithoutHidden(
                state,
                selectVisibleDeviceAccounts(state),
                selectDeviceStaticSessionId(state),
            ),
        selectTokenDefinitions,
        selectTradingPrefilledFromAccount,
        selectPreferredTradingAccount,
        (state: ShownTradingFormAccountState, tradingType: TradingType) =>
            selectTradingFormAccount(state, tradingType),
        (_state: ShownTradingFormAccountState, tradingType: TradingType) => tradingType,
    ],
    (shownAccounts, tokenDefinitions, prefilled, preferredAccount, formAccount, tradingType) => {
        const shownAccount = getTradingFormAccount({
            accounts: shownAccounts,
            tokenDefinitions,
            prefilled,
            preferredAccount,
            tradingType,
        });
        const eligibilityCryptoId = prefilled.key ? prefilled.cryptoId : undefined;
        const isEligible = (account: Account | undefined) =>
            account !== undefined &&
            isAccountEligibleForTrade(account, tradingType, tokenDefinitions, eligibilityCryptoId);

        if (isEligible(shownAccount)) return shownAccount;
        if (isEligible(formAccount)) return formAccount;

        return shownAccount ?? formAccount;
    },
);
