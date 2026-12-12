import { injectDesktopAnalytics } from '@suite/analytics';
import { gotoThunk } from '@suite/router';
import { events } from '@suite-common/analytics';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getEarnRouteParams } from '../../utils/getEarnRouteParams';

type UseOpenYieldVaultParams = {
    from: 'earn-dashboard' | 'earn-positions';
    account: Account | null | undefined;
    vaultId: string;
    vaultAddress: string | null;
};

export const useOpenYieldVault = ({
    from,
    account,
    vaultId,
    vaultAddress,
}: UseOpenYieldVaultParams) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    return () => {
        if (!account || !vaultAddress) return;

        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from,
                to: 'vault-detail',
                networkSymbol: account.symbol,
                vaultId,
            },
        });
        dispatch(
            gotoThunk({
                routeName: 'earn-yield-vault',
                params: getEarnRouteParams({ account, vaultAddress }),
            }),
        );
    };
};
