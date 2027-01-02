import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useReportYieldNavigation } from './useReportYieldNavigation';
import { getEarnRouteParams } from '../../utils/getEarnRouteParams';

type UseOpenYieldVaultParams = {
    from: 'earn-dashboard' | 'earn-positions' | 'asset-detail';
    vaultId: string;
    vaultAddress: string | null;
};

export const useOpenYieldVault = ({ from, vaultId, vaultAddress }: UseOpenYieldVaultParams) => {
    const { dispatch } = useServices(injectDispatch);
    const reportYieldNavigation = useReportYieldNavigation();

    return (account: Account | undefined) => {
        if (!account || !vaultAddress) return;

        reportYieldNavigation({
            action: 'continue',
            from,
            to: 'vault-detail',
            networkSymbol: account.symbol,
            vaultId,
        });
        dispatch(
            gotoThunk({
                routeName: 'earn-yield-vault',
                params: getEarnRouteParams({ account, vaultAddress }),
            }),
        );
    };
};
