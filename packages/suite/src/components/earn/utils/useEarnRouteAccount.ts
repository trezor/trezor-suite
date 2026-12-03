import { parseEarnParams, selectRouterParams } from '@suite/router';
import type { Account, WalletParams } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useRouteParamsAccount } from './useRouteParamsAccount';

export type UseEarnRouteAccountResult = {
    account?: Account;
    routeParams: ReturnType<typeof parseEarnParams>;
};

export const useEarnRouteAccount = (): UseEarnRouteAccountResult => {
    const routeParams = parseEarnParams(useSelector(selectRouterParams));
    const accountParams: WalletParams = routeParams
        ? {
              symbol: routeParams.symbol,
              accountIndex: routeParams.accountIndex,
              accountType: routeParams.accountType,
          }
        : undefined;

    const account = useRouteParamsAccount(accountParams);

    return {
        routeParams,
        account,
    };
};
