import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { getLidoProductId } from '#src/utils/wallet/lido';

export type LidoRoute =
    'earn-staking-position' | 'earn-lido-stake' | 'earn-lido-unstake' | 'earn-lido-claim';

export const useNavigateToLidoRoute = (account: Account) => {
    const { dispatch } = useServices(injectDispatch);

    return (routeName: LidoRoute, replace = false) => {
        if (routeName === 'earn-staking-position') {
            dispatch(
                goToStakingPositionThunk({
                    accountKey: account.key,
                    productId: getLidoProductId(account.symbol),
                    replace,
                }),
            );

            return;
        }

        dispatch(
            gotoThunk({
                routeName,
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    };
};
