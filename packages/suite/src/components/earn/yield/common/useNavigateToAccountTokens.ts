import { useCallback } from 'react';

import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useIsAssetFirstHome } from '#src/views/home/useIsAssetFirstHome';

/** Where the account lists its tokens: the Tokens tab, or the account overview of the asset-first Home. */
export const useNavigateToAccountTokens = (account: Account | undefined) => {
    const { dispatch } = useServices(injectDispatch);
    const isAssetFirstHome = useIsAssetFirstHome();

    return useCallback(() => {
        if (!account) {
            return;
        }

        dispatch(
            gotoThunk({
                routeName: isAssetFirstHome ? 'wallet-index' : 'wallet-tokens',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    }, [account, dispatch, isAssetFirstHome]);
};
