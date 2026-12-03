import { parseEarnParams } from '@suite/router';
import type { Account, WalletParams } from '@suite-common/wallet-types';

import { useBackgroundRouteParams } from '#src/hooks/suite/useBackgroundRouteParams';
import { type EarnRouteAccountFailure } from '#src/types/earn/earnLayout';

import { useRouteParamsAccount } from './useRouteParamsAccount';

export type UseEarnRouteAccountResult = {
    account?: Account;
    routeParams: ReturnType<typeof parseEarnParams>;
    failure: EarnRouteAccountFailure | null;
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

    return { routeParams, account, failure };
};
