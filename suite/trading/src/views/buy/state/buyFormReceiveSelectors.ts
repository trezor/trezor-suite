import { type SelectedAccountRootState, selectSelectedAccountKey } from '@suite/account';
import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import { type NetworkSupportRootState, selectIsNetworkSupported } from '@suite/discovery';
import {
    type BuyFormSelectorState,
    createBuyFormReceiveSelectors,
    selectBuyFormNetworkSymbol,
} from '@suite-common/trading';

export type BuyFormReceiveSelectorState = BuyFormSelectorState &
    SelectedAccountRootState &
    DebugRootState &
    NetworkSupportRootState;

export const {
    selectBuyFormReceiveAccounts,
    selectBuyFormReceiveAccount,
    selectBuyFormReceiveAddress,
    selectBuyFormIsReceiveAddressMissing,
    selectBuyFormIsSubmittable,
    submitBuyFormThunk,
} = createBuyFormReceiveSelectors<BuyFormReceiveSelectorState>({
    selectWalletSelectedAccountKey: selectSelectedAccountKey,
    selectIsDebugModeActive,
});

export const selectBuyFormCanAddReceiveAccount = (state: BuyFormReceiveSelectorState) => {
    const networkSymbol = selectBuyFormNetworkSymbol(state);

    return !!networkSymbol && selectIsNetworkSupported(state, networkSymbol);
};
