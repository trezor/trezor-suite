import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getLidoProductId } from './useLidoStaking';

export type LidoRoute =
    'earn-staking-position' | 'earn-lido-stake' | 'earn-lido-unstake' | 'earn-lido-claim';

/** Opens the account's Lido position on the staking position page, or one of its Lido flows. */
export const useNavigateToLidoRoute = (account: Account) => {
    const { dispatch } = useServices(injectDispatch);

    return (routeName: LidoRoute) => {
        const params = {
            symbol: account.symbol,
            accountIndex: account.index,
            accountType: account.accountType,
        };

        dispatch(
            routeName === 'earn-staking-position'
                ? gotoThunk({
                      routeName,
                      params: { ...params, productId: getLidoProductId(account.symbol) },
                  })
                : gotoThunk({ routeName, params }),
        );
    };
};
