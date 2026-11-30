import { useCallback } from 'react';

import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getAccountRouteParams } from '#src/utils/wallet/accountUtils';

export type AccountOverviewRoute = 'wallet-index' | 'wallet-tokens';

export const useNavigateToAccountRoute = (
    account: Account | undefined,
    routeName: AccountOverviewRoute,
) => {
    const { dispatch } = useServices(injectDispatch);

    return useCallback(() => {
        if (!account) {
            return;
        }

        dispatch(gotoThunk({ routeName, params: getAccountRouteParams(account) }));
    }, [account, dispatch, routeName]);
};
