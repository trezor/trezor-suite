// TODO: @suite/analytics is desktop-only; inject it per platform when the state moves to suite-common.
import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type BuyFormSelectorState, buyFormActions } from '@suite-common/trading';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { selectBuyFormAmountLimit } from './buyFormAmountLimitSelectors';

export type FillBuyFormAmountLimitThunkState = BuyFormSelectorState;

export type FillBuyFormAmountLimitThunkDeps = WithServices<DesktopAnalyticsDep>;

export const fillBuyFormAmountLimitThunk = createThunk<
    void,
    void,
    { state: FillBuyFormAmountLimitThunkState; extra: FillBuyFormAmountLimitThunkDeps }
>('@suite/trading/buyForm/fillAmountLimit', (_, { dispatch, getState, extra }) => {
    const amountLimit = selectBuyFormAmountLimit(getState());

    if (!amountLimit) {
        return;
    }

    const { limit, amountType, amount } = amountLimit;

    extra.services.analytics.report({
        type: events.tradingAmountLimitFillEvent.name,
        payload: { type: 'buy', limit, amountType },
    });
    dispatch(buyFormActions.amountChanged({ amount, amountInput: amountType }));
});
