import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { useBitcoinAmountUnit } from '@suite/amount';
import { selectIsFeeRefetchBlockedByModal } from '@suite/fees';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import {
    type TradingComposedTransactionInfo,
    buildExchangeComposeInputs,
    buildTradingComposeFormState,
    exchangeThunks,
    getTradingFormState,
    hasEip712SignDataType,
    selectTradingComposedTransactionInfo,
    selectTradingExchangeActiveTrade,
    selectTradingExchangeProviders,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeSelectedQuote,
    tradingActions,
} from '@suite-common/trading';
import {
    type FeesRootState,
    selectConvertedNetworkFeeInfo,
    useFetchFeesOnce,
    useRefetchFees,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useTradingAssetDecimals } from '#src/hooks/wallet/trading/form/common/useTradingAssetDecimals';

export const useTradingExchangeConfirmFees = (account: Account | undefined) => {
    const { dispatch } = useServices(injectDispatch);

    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const trade = useSelector(selectTradingExchangeActiveTrade);
    const feeInfo = useSelector((state: FeesRootState) =>
        selectConvertedNetworkFeeInfo(state, account?.symbol),
    );
    const device = useSelector((state: DeviceRootState) => selectSelectedDevice(state));
    const providers = useSelector(selectTradingExchangeProviders);
    const receiveAccountKey = useSelector(selectTradingExchangeReceiveAccountKey);
    const { composed, selectedFee } = useSelector(selectTradingComposedTransactionInfo);

    const { isBtcSatsAmountUnit: shouldSendInSats } = useBitcoinAmountUnit(account?.symbol);
    const { getAssetDecimals } = useTradingAssetDecimals();

    const selectedTrade = trade?.data ?? selectedQuote;
    const decimals = getAssetDecimals({ accountKey: account?.key, cryptoId: selectedTrade?.send });

    const isRefetchDisabled = useSelector(selectIsFeeRefetchBlockedByModal);

    useFetchFeesOnce({ networkSymbol: account?.symbol });
    useRefetchFees({ networkSymbol: account?.symbol, isDisabled: isRefetchDisabled });

    const { sendAddress } = selectedTrade ?? {};
    const dexTransactionData = selectedQuote?.dexTx?.data;
    const feeTransactionKey = dexTransactionData ?? sendAddress ?? '';

    const composeRequestRef = useRef<{ abort: () => void } | null>(null);
    const [composableFeeLevels, setComposableFeeLevels] = useState<string[]>();
    const [composedFeeTransactionKey, setComposedFeeTransactionKey] = useState<string>();
    const [hasComposeFailed, setHasComposeFailed] = useState(false);

    const compose = useCallback(
        (composeAccount: Account) => {
            composeRequestRef.current?.abort();
            const request = dispatch(
                exchangeThunks.composeTradeFeeLevelsThunk({
                    account: composeAccount,
                    decimals,
                    shouldSendInSats,
                }),
            );
            composeRequestRef.current = request;

            request.then(result => {
                if (composeRequestRef.current !== request) {
                    return;
                }

                const isFulfilled =
                    exchangeThunks.composeTradeFeeLevelsThunk.fulfilled.match(result);

                setComposedFeeTransactionKey(isFulfilled ? feeTransactionKey : undefined);
                setHasComposeFailed(!isFulfilled);
                setComposableFeeLevels(isFulfilled ? result.payload : undefined);
            });
        },
        [dispatch, decimals, shouldSendInSats, feeTransactionKey],
    );

    useEffect(() => {
        if (!account) {
            return;
        }

        compose(account);

        return () => composeRequestRef.current?.abort();
    }, [account, compose, feeInfo, sendAddress, dexTransactionData]);

    const composeFormState = useMemo(() => {
        if (!account || !composed || !selectedTrade || hasEip712SignDataType(selectedTrade)) {
            return undefined;
        }

        const composeInputs = buildExchangeComposeInputs({
            selectedQuote,
            selectedTrade,
            networkType: account.networkType,
            decimals,
            shouldSendInSats,
        });

        if (!composeInputs) {
            return undefined;
        }

        return buildTradingComposeFormState({
            account,
            device,
            ...composeInputs.recomposeInputs,
            setMaxOutputId: undefined,
            composed,
            selectedFee,
            tradingFormState: getTradingFormState({
                activeSection: 'exchange',
                providers,
                trade: composeInputs.trade,
                isSlip24Active: false,
                sendAccountKey: account.key,
                receiveAccountKey,
            }),
        });
    }, [
        account,
        composed,
        decimals,
        device,
        providers,
        receiveAccountKey,
        selectedFee,
        selectedQuote,
        selectedTrade,
        shouldSendInSats,
    ]);

    const applySelectedFee = (composedTransactionInfo: TradingComposedTransactionInfo) => {
        if (!account) {
            return;
        }

        dispatch(tradingActions.saveComposedTransactionInfo(composedTransactionInfo));
        setComposableFeeLevels(undefined);
        compose(account);
    };

    const retryNetworkFee = () => {
        if (account) {
            setHasComposeFailed(false);
            compose(account);
        }
    };

    return {
        feeInfo,
        composeFormState,
        applySelectedFee,
        composableFeeLevels,
        isNetworkFeeLoading: composedFeeTransactionKey !== feeTransactionKey,
        hasNetworkFeeFailed: hasComposeFailed,
        retryNetworkFee,
    };
};
