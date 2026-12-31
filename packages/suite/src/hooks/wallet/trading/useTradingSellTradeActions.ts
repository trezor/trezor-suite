import { useSelector } from 'react-redux';

import { useBitcoinAmountUnit } from '@suite/amount';
import { gotoThunk } from '@suite/router';
import { selectHasExperimentalFeature } from '@suite/settings';
import { type DeviceRootState } from '@suite-common/device';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import {
    type TradingSignAndPushSendFormTransactionProps,
    isTradingError,
    selectTradingIsSlip24SellAllowed,
    selectTradingSellAccountKey,
    selectTradingSellActiveTrade,
    selectTradingSellSelectedQuote,
    sellThunks,
} from '@suite-common/trading';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectSendFormAttemptId,
    sendFormActions,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';
import { deepEqual } from '@trezor/utils';

import { signAndPushSendFormTransactionThunk } from '#src/actions/wallet/send/sendFormThunks';
import { useTradingAssetDecimals } from '#src/hooks/wallet/trading/form/common/useTradingAssetDecimals';
import { useTradingFormAccount } from '#src/hooks/wallet/trading/form/useTradingFormAccount';

import { useTradingErrorToast } from './useTradingErrorToast';

export const useTradingSellTradeActions = () => {
    const { dispatch, getState } = useServices(injectDispatch, injectGetState);
    const { showTradingErrorToast } = useTradingErrorToast();

    const accountKey = useSelector(selectTradingSellAccountKey);
    const selectedQuote = useSelector(selectTradingSellSelectedQuote);
    const trade = useSelector(selectTradingSellActiveTrade);

    const { account: formAccount } = useTradingFormAccount('sell');
    const tradeSendAccount = useSelector(
        (state: AccountsRootState) => selectAccountByKey(state, trade?.sendAccountKey) ?? undefined,
    );
    const account = tradeSendAccount ?? formAccount;

    const { isBtcSatsAmountUnit: shouldSendInSats } = useBitcoinAmountUnit(account?.symbol);

    const { getAssetDecimals } = useTradingAssetDecimals();
    const sellCryptoId = (trade?.data ?? selectedQuote)?.cryptoCurrency;
    const decimals = getAssetDecimals({ accountKey: account?.key, cryptoId: sellCryptoId });

    const isSlip24FeatureEnabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureEnabled(state, Feature.trading.slip24, true),
    );
    const isSlip24ExperimentalFeatureEnabled = useSelector(selectHasExperimentalFeature('slip24'));
    const isSlip24Active = useSelector((state: DeviceRootState) =>
        account
            ? selectTradingIsSlip24SellAllowed(
                  state,
                  account,
                  isSlip24FeatureEnabled && isSlip24ExperimentalFeatureEnabled,
              )
            : false,
    );

    const isCurrentTrade = (retryId: string) =>
        selectSendFormAttemptId(getState()) === retryId &&
        selectTradingSellAccountKey(getState()) === accountKey &&
        selectTradingSellActiveTrade(getState())?.key === trade?.key &&
        deepEqual(selectTradingSellSelectedQuote(getState()), selectedQuote);

    const sendTransaction = async (retryId?: string) => {
        if (!account) return false;

        // The user can leave while the trade is being prepared, before there is anything to sign.
        const attemptId = retryId ?? crypto.randomUUID();
        dispatch(sendFormActions.startAttempt(attemptId));

        const nextStep = () => {
            dispatch(gotoThunk({ routeName: 'wallet-trading-sell-detail' }));
        };

        const signAndPushSendFormTransaction = async ({
            formState,
            precomposedTransaction,
            selectedAccount,
            paymentRequests,
        }: TradingSignAndPushSendFormTransactionProps) => {
            if (retryId && !isCurrentTrade(retryId)) return;

            return await dispatch(
                signAndPushSendFormTransactionThunk({
                    formState,
                    precomposedTransaction,
                    selectedAccount,
                    paymentRequests,
                    attemptId,
                }),
            ).unwrap();
        };

        try {
            await dispatch(
                sellThunks.sendTransactionThunk({
                    account,
                    trade: trade?.data,
                    shouldSendInSats,
                    decimals,
                    isSlip24Active,
                    nextStep,
                    signAndPushSendFormTransaction,
                }),
            ).unwrap();

            return true;
        } catch (e) {
            if (!isTradingError(e)) {
                return false;
            }

            showTradingErrorToast(e);

            return false;
        }
    };

    return {
        account,
        sendTransaction,
    };
};
