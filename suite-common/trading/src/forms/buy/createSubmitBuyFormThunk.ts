import { type QueryClientDep } from '@suite-common/react-query';
import { type AccountKey } from '@suite-common/wallet-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import {
    type BuyFormBuyInfo,
    getCachedBuyFormAsset,
    getCachedBuyFormBuyInfo,
} from './buyFormCatalogs';
import {
    type BuyFormSelectorState,
    selectBuyFormQuote,
    selectBuyFormReceiveExtraField,
} from './buyFormSelectors';
import { BUY_FORM_THUNK_PREFIX } from './buyFormThunks';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { type TradingAssetOption } from '../../types';

export type SubmitBuyFormThunkDeps<TState extends BuyFormSelectorState> = {
    selectBuyFormIsSubmittable: (
        state: TState,
        asset: TradingAssetOption | undefined,
        buyInfo: BuyFormBuyInfo | undefined,
    ) => boolean;
    selectBuyFormReceiveAccountKey: (state: TState) => AccountKey | undefined;
    selectBuyFormReceiveAddress: (state: TState) => string | undefined;
};

export type SubmitBuyFormThunkExtra = WithServices<QueryClientDep>;

export type SubmitBuyFormThunk<TState extends BuyFormSelectorState> = ReturnType<
    typeof createThunk<void, void, { state: TState; extra: SubmitBuyFormThunkExtra }>
>;

export const createSubmitBuyFormThunk = <TState extends BuyFormSelectorState>(
    deps: SubmitBuyFormThunkDeps<TState>,
): SubmitBuyFormThunk<TState> =>
    createThunk<void, void, { state: TState; extra: SubmitBuyFormThunkExtra }>(
        `${BUY_FORM_THUNK_PREFIX}/submit`,
        (_, { dispatch, getState, extra }) => {
            const { queryClient } = extra.services;
            const isSubmittable = deps.selectBuyFormIsSubmittable(
                getState(),
                getCachedBuyFormAsset(queryClient, getState()),
                getCachedBuyFormBuyInfo(queryClient),
            );

            if (!isSubmittable) {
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
