// TODO: @suite/analytics is desktop-only; inject it per platform when the state moves to suite-common.
import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type SellFormSelectorState, sellFormActions } from '@suite-common/trading';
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
