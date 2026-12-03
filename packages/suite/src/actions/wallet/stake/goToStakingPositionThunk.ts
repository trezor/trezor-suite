import { type AnchorType, type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import {
    type StakingAccountProductRootState,
    selectStakingAccountShownProductDescriptor,
} from '@suite-common/earn-staking';
import { selectAccountByKey } from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

type GoToStakingPositionThunkState = GotoThunkState & StakingAccountProductRootState;

type GoToStakingPositionThunkDeps = GotoThunkDeps;

type GoToStakingPositionThunkParams = {
    accountKey: AccountKey;
    anchor?: AnchorType;
};

// Opens the staking position page of an account on the product its staking is shown on, as the
// Earn dashboard does. An unknown account, or one of a network without a stakeable product, has no
// page to open.
export const goToStakingPositionThunk = createThunk<
    void,
    GoToStakingPositionThunkParams,
    { state: GoToStakingPositionThunkState; extra: GoToStakingPositionThunkDeps }
>('@earn/goToStakingPosition', ({ accountKey, anchor }, { dispatch, getState }) => {
    const account = selectAccountByKey(getState(), accountKey);
    const descriptor = selectStakingAccountShownProductDescriptor(getState(), accountKey);

    if (!account || descriptor === null) {
        return;
    }

    dispatch(
        gotoThunk({
            routeName: 'earn-staking-position',
            params: {
                symbol: account.symbol,
                accountIndex: account.index,
                accountType: account.accountType,
                productId: descriptor.id,
            },
            anchor,
        }),
    );
});
