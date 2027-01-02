import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type YieldNavigationPayload, useReportYieldNavigation } from './useReportYieldNavigation';
import { getEarnRouteParams } from '../../utils/getEarnRouteParams';

type YieldVaultOrigin = Extract<
    YieldNavigationPayload['from'],
    'earn-dashboard' | 'earn-positions' | 'choose-account-sheet'
>;

type UseOpenYieldVaultParams = {
    vaultId: string;
    vaultAddress: string | null;
};

export const useOpenYieldVault = ({ vaultId, vaultAddress }: UseOpenYieldVaultParams) => {
    const { dispatch } = useServices(injectDispatch);
    const reportYieldNavigation = useReportYieldNavigation();

    return (account: Account, from: YieldVaultOrigin) => {
        if (!vaultAddress) return;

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
