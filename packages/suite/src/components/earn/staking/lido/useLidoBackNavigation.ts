import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getLidoProductId } from './useLidoStaking';

/**
 * Goes back from a Lido flow to the account's Lido position. The position is named outright
 * instead of taken from the page visited before, which a flow opened by its address does not have.
 */
export const useLidoBackNavigation = (account: Account | undefined) => {
    const { dispatch } = useServices(injectDispatch);

    return () => {
        if (account === undefined) {
            dispatch(gotoThunk({ routeName: 'suite-earn' }));

            return;
        }

        dispatch(
            gotoThunk({
                routeName: 'earn-staking-position',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                    productId: getLidoProductId(account.symbol),
                },
            }),
        );
    };
};
