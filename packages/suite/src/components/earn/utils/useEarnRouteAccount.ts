import { parseEarnParams } from '@suite/router';
import type { Account, WalletParams } from '@suite-common/wallet-types';

import { useBackgroundRouteParams } from '#src/hooks/suite/useBackgroundRouteParams';
import { type EarnLayoutFallbackState } from '#src/types/earn/earnLayout';

import { useIsRouteAccountPending } from './useIsRouteAccountPending';
import { useRouteParamsAccount } from './useRouteParamsAccount';

export type UseEarnRouteAccountResult = {
    account?: Account;
    routeParams: ReturnType<typeof parseEarnParams>;
    /** What the page shows while there is no account to work with. */
    fallback: EarnLayoutFallbackState;
};

export const useEarnRouteAccount = (): UseEarnRouteAccountResult => {
    const routeParams = parseEarnParams(useBackgroundRouteParams());

    const accountParams: WalletParams = routeParams
        ? {
              symbol: routeParams.symbol,
              accountIndex: routeParams.accountIndex,
              accountType: routeParams.accountType,
          }
        : undefined;

    const { account, failure } = useRouteParamsAccount(accountParams);

    const isAccountPending = useIsRouteAccountPending();

    const getFallback = (): EarnLayoutFallbackState => {
        if (!routeParams) return { status: 'invalid', reason: 'missing-route-params' };
        if (failure !== null) return { status: 'account-failed', failure };
        if (isAccountPending) return { status: 'loading' };

        return { status: 'invalid', reason: 'missing-account' };
    };

    return { routeParams, account, fallback: getFallback() };
};
