import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { selectAccounts } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { filterReceiveAccounts } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { type BuyFormBuyInfo } from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyFormCanUseExternalAddress,
    selectBuyFormIsQuoteReady,
    selectBuyFormNetworkSymbol,
    selectBuyFormReceive,
} from './buyFormSelectors';
import { type SubmitBuyFormThunk, createSubmitBuyFormThunk } from './createSubmitBuyFormThunk';
import { selectTradingBuyReceiveAccountKey } from '../../selectors/tradingSelectors';
import { type TradingAssetOption } from '../../types';
import { getReceiveAccountKey, getReceiveAddress } from '../../utils/receiveSelectionUtils';

export type BuyFormReceiveSelectorsDeps<TState extends BuyFormSelectorState> = {
    selectWalletSelectedAccountKey: (state: TState) => AccountKey | undefined;
    selectIsDebugModeActive: (state: TState) => boolean;
};

export type BuyFormReceiveSelectors<TState extends BuyFormSelectorState> = {
    selectBuyFormReceiveAccounts: (state: TState) => Account[];
    selectBuyFormReceiveAccountKey: (state: TState) => AccountKey | undefined;
    selectBuyFormReceiveAccount: (state: TState) => Account | null;
    selectBuyFormReceiveAddress: (state: TState) => string | undefined;
    selectBuyFormIsReceiveAddressMissing: (
        state: TState,
        asset: TradingAssetOption | undefined,
        buyInfo: BuyFormBuyInfo | undefined,
    ) => boolean;
    selectBuyFormIsSubmittable: (
        state: TState,
        asset: TradingAssetOption | undefined,
        buyInfo: BuyFormBuyInfo | undefined,
    ) => boolean;
    submitBuyFormThunk: SubmitBuyFormThunk<TState>;
};

export const createBuyFormReceiveSelectors = <TState extends BuyFormSelectorState>(
    deps: BuyFormReceiveSelectorsDeps<TState>,
): BuyFormReceiveSelectors<TState> => {
    const createMemoizedSelector = createWeakMapSelector.withTypes<TState>();

    // TEMPORARY(copy): packages/suite/src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/selectReceiveAccountsByNetworkSymbol.ts → @suite-common/trading
    const selectBuyFormReceiveAccounts = createMemoizedSelector(
        [
            selectAccounts,
            selectSupportedNetworkSymbols,
            selectDeviceStaticSessionId,
            deps.selectIsDebugModeActive,
            selectBuyFormNetworkSymbol,
        ],
        (accounts, supportedNetworks, staticSessionId, isDebug, symbol) =>
            returnStableArrayIfEmpty(
                filterReceiveAccounts({
                    accounts,
                    supportedNetworks,
                    deviceState: staticSessionId ?? undefined,
                    symbol,
                    isDebug,
                }),
            ),
    );

    const selectBuyFormReceiveAccountKey = createMemoizedSelector(
        [
            selectBuyFormReceive,
            selectBuyFormReceiveAccounts,
            selectTradingBuyReceiveAccountKey,
            deps.selectWalletSelectedAccountKey,
        ],
        (receive, receiveAccounts, persistedAccountKey, walletSelectedAccountKey) =>
            getReceiveAccountKey({
                receive,
                receiveAccounts,
                persistedAccountKey,
                walletSelectedAccountKey,
            }),
    );

    const selectBuyFormReceiveAccount = createMemoizedSelector(
        [selectBuyFormReceiveAccounts, selectBuyFormReceiveAccountKey],
        (receiveAccounts, receiveAccountKey) =>
            receiveAccounts.find(account => account.key === receiveAccountKey) ?? null,
    );

    const selectBuyFormReceiveAddress = createMemoizedSelector(
        [selectBuyFormReceive, selectBuyFormReceiveAccount, selectBuyFormCanUseExternalAddress],
        (receive, receiveAccount, canUseExternalAddress) =>
            getReceiveAddress({ receive, receiveAccount, canUseExternalAddress }),
    );

    const selectBuyFormIsReceiveAddressMissing = (
        state: TState,
        asset: TradingAssetOption | undefined,
        buyInfo: BuyFormBuyInfo | undefined,
    ) => selectBuyFormIsQuoteReady(state, asset, buyInfo) && !selectBuyFormReceiveAddress(state);

    const selectBuyFormIsSubmittable = (
        state: TState,
        asset: TradingAssetOption | undefined,
        buyInfo: BuyFormBuyInfo | undefined,
    ) => selectBuyFormIsQuoteReady(state, asset, buyInfo) && !!selectBuyFormReceiveAddress(state);

    return {
        selectBuyFormReceiveAccounts,
        selectBuyFormReceiveAccountKey,
        selectBuyFormReceiveAccount,
        selectBuyFormReceiveAddress,
        selectBuyFormIsReceiveAddressMissing,
        selectBuyFormIsSubmittable,
        submitBuyFormThunk: createSubmitBuyFormThunk<TState>({
            selectBuyFormIsSubmittable,
            selectBuyFormReceiveAccountKey,
            selectBuyFormReceiveAddress,
        }),
    };
};
