import { goBackThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getLidoProductId } from '#src/utils/wallet/lido';

export const useLidoBackNavigation = (account: Account | undefined) => {
    const { dispatch } = useServices(injectDispatch);

    // A direct link has no Suite history. Replace it so Back on the position cannot reopen the form.
    return () =>
        dispatch(
            goBackThunk({
                fallback: account
                    ? {
                          routeName: 'earn-staking-position',
                          params: {
                              symbol: account.symbol,
                              accountIndex: account.index,
                              accountType: account.accountType,
                              productId: getLidoProductId(account.symbol),
                          },
                          replace: true,
                      }
                    : { routeName: 'suite-earn', replace: true },
            }),
        );
};
