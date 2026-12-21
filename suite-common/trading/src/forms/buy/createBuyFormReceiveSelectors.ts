import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectNetworkConfigs, selectSupportedNetworkSymbols } from '@suite-common/networks';
import { selectAccounts } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { filterReceiveAccounts } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getBuyFormAsset } from './buyFormCatalogs';
import {
    type BuyFormBuyInfo,
    type BuyFormSelectorState,
    selectBuyFormCryptoId,
    selectBuyFormIsQuoteReady,
    selectBuyFormNetworkSymbol,
    selectBuyFormQuotesRequest,
    selectBuyFormReceive,
    selectSelectedBuyQuote,
} from './buyFormSelectors';
import { type BuyQuotesParams } from '../../queries/buy/buyQuotesQuery';
import { type TradingInfoCatalog } from '../../queries/catalogs/useTradingInfoCatalogQuery';
import { selectTradingFormAccount } from '../../selectors/tradingSelectors';
import { getReceiveAccountKey, getReceiveAddress } from '../../utils/receiveSelectionUtils';

export type BuyFormReceiveSelectorsDeps<TState extends BuyFormSelectorState> = {
    selectWalletSelectedAccountKey: (state: TState) => AccountKey | undefined;
    selectIsDebugModeActive: (state: TState) => boolean;
};

export type BuyFormReceiveSelectors<TState extends BuyFormSelectorState> = {
    selectBuyQuotesParams: (
        state: TState,
        buyInfo: BuyFormBuyInfo | undefined,
        catalog: TradingInfoCatalog | undefined,
    ) => BuyQuotesParams | undefined;
    selectBuyFormReceiveAccounts: (state: TState) => Account[];
    selectBuyFormReceiveAccountKey: (state: TState) => AccountKey | undefined;
    selectBuyFormReceiveAccount: (state: TState) => Account | null;
    selectBuyFormRequestReceiveAddress: (state: TState) => string | undefined;
    selectBuyFormReceiveAddress: (state: TState) => string | undefined;
    selectBuyFormIsSubmittable: (state: TState, buyInfo: BuyFormBuyInfo | undefined) => boolean;
};

export const createBuyFormReceiveSelectors = <TState extends BuyFormSelectorState>(
    deps: BuyFormReceiveSelectorsDeps<TState>,
): BuyFormReceiveSelectors<TState> => {
    const createMemoizedSelector = createWeakMapSelector.withTypes<TState>();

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
            (state: TState) => selectTradingFormAccount(state, 'buy'),
            deps.selectWalletSelectedAccountKey,
        ],
        (receive, receiveAccounts, formAccount, walletSelectedAccountKey) =>
            getReceiveAccountKey({
                receive,
                receiveAccounts,
                formAccountKey: formAccount?.key,
                walletSelectedAccountKey,
            }),
    );

    const selectBuyFormReceiveAccount = createMemoizedSelector(
        [selectBuyFormReceiveAccounts, selectBuyFormReceiveAccountKey],
        (receiveAccounts, receiveAccountKey) =>
            receiveAccounts.find(account => account.key === receiveAccountKey) ?? null,
    );

    const selectBuyFormRequestReceiveAddress = createMemoizedSelector(
        [selectBuyFormReceive, selectBuyFormReceiveAccount],
        (receive, receiveAccount) =>
            getReceiveAddress({ receive, receiveAccount, canUseExternalAddress: true }),
    );

    const selectBuyFormReceiveAddress = createMemoizedSelector(
        [
            selectBuyFormReceive,
            selectBuyFormReceiveAccount,
            (state: TState) => selectSelectedBuyQuote(state)?.canUseExternalAddress ?? true,
        ],
        (receive, receiveAccount, canUseExternalAddress) =>
            getReceiveAddress({ receive, receiveAccount, canUseExternalAddress }),
    );

    const selectBuyFormIsSubmittable = (state: TState, buyInfo: BuyFormBuyInfo | undefined) =>
        selectBuyFormIsQuoteReady(state, buyInfo) && !!selectBuyFormReceiveAddress(state);

    const selectAsset = createMemoizedSelector(
        [
            selectBuyFormCryptoId,
            (_state, catalog: TradingInfoCatalog | undefined) => catalog,
            selectNetworkConfigs,
        ],
        getBuyFormAsset,
    );

    const selectRequest = (
        state: TState,
        buyInfo: BuyFormBuyInfo | undefined,
        catalog: TradingInfoCatalog | undefined,
    ) => {
        const asset = selectAsset(state, catalog);
        if (!asset) {
            return undefined;
        }

        return selectBuyFormQuotesRequest(state, {
            buyInfo,
            receiveAddress: selectBuyFormRequestReceiveAddress(state),
            receiveCurrency: asset.id,
        });
    };

    const selectBuyQuotesParams = createMemoizedSelector(
        [selectRequest, selectBuyFormReceiveAccountKey],
        (request, receiveAccountKey) => request && { request, receiveAccountKey },
    );

    return {
        selectBuyQuotesParams,
        selectBuyFormReceiveAccounts,
        selectBuyFormReceiveAccountKey,
        selectBuyFormReceiveAccount,
        selectBuyFormRequestReceiveAddress,
        selectBuyFormReceiveAddress,
        selectBuyFormIsSubmittable,
    };
};
