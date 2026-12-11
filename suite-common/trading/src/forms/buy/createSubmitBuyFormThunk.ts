import { type AccountKey } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

import {
    type BuyFormSelectorState,
    selectBuyFormQuote,
    selectBuyFormReceiveExtraField,
} from './buyFormSelectors';
import { BUY_FORM_THUNK_PREFIX } from './buyFormThunks';
import { tradingBuyActions } from '../../reducers/buyReducer';

export type SubmitBuyFormThunkDeps<TState extends BuyFormSelectorState> = {
    selectBuyFormIsSubmittable: (state: TState) => boolean;
    selectBuyFormReceiveAccountKey: (state: TState) => AccountKey | undefined;
    selectBuyFormReceiveAddress: (state: TState) => string | undefined;
};

export type SubmitBuyFormThunk<TState extends BuyFormSelectorState> = ReturnType<
    typeof createThunk<void, void, { state: TState }>
>;

export const createSubmitBuyFormThunk = <TState extends BuyFormSelectorState>(
    deps: SubmitBuyFormThunkDeps<TState>,
): SubmitBuyFormThunk<TState> =>
    createThunk<void, void, { state: TState }>(
        `${BUY_FORM_THUNK_PREFIX}/submit`,
        (_, { dispatch, getState }) => {
            if (!deps.selectBuyFormIsSubmittable(getState())) {
                return;
            }

            dispatch(tradingBuyActions.saveSelectedQuote(selectBuyFormQuote(getState())));
            dispatch(
                tradingBuyActions.setReceiveAccountKey(
                    deps.selectBuyFormReceiveAccountKey(getState()),
                ),
            );
            dispatch(
                tradingBuyActions.setReceiveAddress(deps.selectBuyFormReceiveAddress(getState())),
            );
            dispatch(tradingBuyActions.setExtraField(selectBuyFormReceiveExtraField(getState())));
        },
    );
