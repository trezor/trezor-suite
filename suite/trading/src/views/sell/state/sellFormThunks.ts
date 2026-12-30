// TODO: @suite/analytics is desktop-only; inject it per platform when the state moves to suite-common.
import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import {
    type SellFormSelectorState,
    type SellQuote,
    selectSellFormCryptoAmount,
    selectSellFormFractionAmount,
    selectSellFormTokenMaxAmount,
    sellFormActions,
} from '@suite-common/trading';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { selectSellFormAmountLimit } from './sellFormAmountLimitSelectors';

export type FillSellFormAmountLimitThunkState = SellFormSelectorState;

export type FillSellFormAmountLimitThunkDeps = WithServices<DesktopAnalyticsDep>;

export const fillSellFormAmountLimitThunk = createThunk<
    void,
    void,
    { state: FillSellFormAmountLimitThunkState; extra: FillSellFormAmountLimitThunkDeps }
>('@suite/trading/sellForm/fillAmountLimit', (_, { dispatch, getState, extra }) => {
    const amountLimit = selectSellFormAmountLimit(getState());

    if (!amountLimit) {
        return;
    }

    const { limit, amountType, amount } = amountLimit;

    extra.services.analytics.report({
        type: events.tradingAmountLimitFillEvent.name,
        payload: { type: 'sell', limit, amountType },
    });
    dispatch(sellFormActions.amountChanged({ amount, amountInput: amountType }));
});

const FRACTION_DIVISORS = { '25%': 4, '50%': 2 } as const;

export type SellFormFractionButton = '25%' | '50%' | 'max';

export type ApplySellFormFractionParams = {
    button: SellFormFractionButton;
    feeInSubunits: string | undefined;
    quote: SellQuote | undefined;
};

export type ApplySellFormFractionThunkState = SellFormSelectorState;

export type ApplySellFormFractionThunkDeps = WithServices<DesktopAnalyticsDep>;

// TODO: share with the exchange form when it is rebuilt on a slice.
export const applySellFormFractionThunk = createThunk<
    void,
    ApplySellFormFractionParams,
    { state: ApplySellFormFractionThunkState; extra: ApplySellFormFractionThunkDeps }
>(
    '@suite/trading/sellForm/applyFraction',
    ({ button, feeInSubunits, quote }, { dispatch, getState, extra }) => {
        extra.services.analytics.report({
            type: events.appFormPercentButtonsEvent.name,
            payload: { type: 'sell', value: button },
        });

        if (button === 'max') {
            dispatch(
                sellFormActions.fractionApplied({
                    amount:
                        selectSellFormTokenMaxAmount(getState()) ??
                        selectSellFormCryptoAmount(getState(), quote),
                    isMax: true,
                }),
            );

            return;
        }

        const amount = selectSellFormFractionAmount(getState(), {
            divisor: FRACTION_DIVISORS[button],
            feeInSubunits,
        });

        if (amount !== undefined) {
            dispatch(sellFormActions.fractionApplied({ amount, isMax: false }));
        }
    },
);
