import { type AnchorType, type GotoThunkDeps, type GotoThunkState, gotoThunk } from '@suite/router';
import { type DeviceRootState } from '@suite-common/device';
import {
    type StakingAccountProductRootState,
    selectStakingAccountShownProductDescriptor,
} from '@suite-common/earn-staking';
import { type StakingProductId } from '@suite-common/earn-staking-common';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import type { Account, AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createThunk } from '@trezor/redux-utils';

const findStakingAccountBySymbol = (
    state: GoToStakingPositionThunkState,
    symbol: NetworkSymbol,
): Account | undefined => {
    const accounts = selectVisibleDeviceAccounts(state).filter(
        account => account.symbol === symbol,
    );

    return (
        accounts.find(account => account.accountType === 'normal' && account.index === 0) ??
        accounts.find(account => account.accountType === 'normal') ??
        accounts[0]
    );
};

type GoToStakingPositionThunkState = GotoThunkState &
    StakingAccountProductRootState &
    AccountsRootState &
    DeviceRootState;

type GoToStakingPositionThunkDeps = GotoThunkDeps;

type GoToStakingPositionThunkParams = (
    | { accountKey: AccountKey }
    | {
          /** The first normal account of the network, as the buy does; else any account of it. */
          symbol: NetworkSymbol;
      }
) & {
    productId?: StakingProductId;
    anchor?: AnchorType;
    /** Swaps the current history entry for the page, as a finished flow leaves no page to go back to. */
    replace?: boolean;
};

// Opens the staking position page of an account on the product its staking is shown on, as the
// Earn dashboard does. The page resolves its link with the same selector, so it stays on that
// product. An unknown account, or one of a network without a stakeable product, has no page to open.
export const goToStakingPositionThunk = createThunk<
    void,
    GoToStakingPositionThunkParams,
    { state: GoToStakingPositionThunkState; extra: GoToStakingPositionThunkDeps }
>('@earn/goToStakingPosition', (params, { dispatch, getState }) => {
    const account =
        'accountKey' in params
            ? selectAccountByKey(getState(), params.accountKey)
            : findStakingAccountBySymbol(getState(), params.symbol);

    if (!account) return;

    const descriptor = selectStakingAccountShownProductDescriptor(
        getState(),
        account.key,
        params.productId,
    );

    if (descriptor === null) return;

    dispatch(
        gotoThunk({
            routeName: 'earn-staking-position',
            params: {
                symbol: account.symbol,
                accountIndex: account.index,
                accountType: account.accountType,
                productId: descriptor.id,
            },
            anchor: params.anchor,
            replace: params.replace,
        }),
    );
});
