import { useSelector } from 'react-redux';

import { useStartTradingFlow } from '@suite/trading';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type TradingFormAccountRootState,
    selectIsTradingNetworkFeeMissing,
    selectTradingSendAccount,
    tradingSellActions,
} from '@suite-common/trading';
import { isAmountTooHigh } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectSellQuoteThunk } from '#src/actions/wallet/trading/sell/selectSellQuoteThunk';
import { useTradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { getTradingFirstOutput } from '#src/utils/wallet/trading/tradingUtils';
import { TradingFormOfferConfirmButton } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferConfirmButton';
import { TradingFormOfferOTC } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferOTC';
import { useTradingFormOfferCommon } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/hooks/useTradingFormOfferCommon';

export const TradingFormOfferSellActions = () => {
    // React Compiler: `watch` keeps one identity for the form's whole life, so a compiled
    // render-time read of it freezes on the first render. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const { dispatch } = useServices(injectDispatch);
    const startTradingFlow = useStartTradingFlow();
    const context = useTradingFormContext<'sell'>();
    const {
        watch,
        getValues,
        shouldSendInSats,
        form: { state, helpers },
    } = context;
    const account = useSelector((reduxState: TradingFormAccountRootState) =>
        selectTradingSendAccount(reduxState, 'sell', selectSelectedDeviceKey(reduxState)),
    );
    const isNetworkFeeMissing = useSelector(selectIsTradingNetworkFeeMissing);

    const { outputs } = watch();
    const { amount, tokenAddress } = getTradingFirstOutput(outputs);
    const areSatsUsed = !!shouldSendInSats;

    const amountTooHigh = account
        ? isAmountTooHigh({
              amount,
              contractAddress: tokenAddress,
              account,
              areSatsUsed,
          })
        : false;

    const { quote, isBaseButtonDisabled } = useTradingFormOfferCommon<'sell'>();

    const isButtonDisabled =
        !account ||
        isBaseButtonDisabled ||
        amountTooHigh ||
        isNetworkFeeMissing ||
        state.isFormLoading;

    const onSelectQuote = () => {
        if (!quote) return;

        startTradingFlow();
        dispatch(tradingSellActions.saveFormValues(getValues()));
        dispatch(selectSellQuoteThunk({ quote, fractionButton: helpers.fractionButton }));
    };

    return (
        <>
            {!isButtonDisabled && (
                <TradingFormOfferConfirmButton
                    translationId="TR_CONTINUE"
                    onClick={onSelectQuote}
                    testId="@trading/form/sell-button"
                />
            )}

            <TradingFormOfferOTC />
        </>
    );
};
