import { parseStakingParams } from '@suite/router';
import type { Account, WalletParams } from '@suite-common/wallet-types';

import { useBackgroundRouteParams } from '#src/hooks/suite/useBackgroundRouteParams';
import { type EarnRouteAccountFailure } from '#src/types/earn/earnLayout';

import { useRouteParamsAccount } from './useRouteParamsAccount';

export type UseStakingRouteAccountResult = {
    account?: Account;
    routeParams: ReturnType<typeof parseStakingParams>;
    failure: EarnRouteAccountFailure | null;
};

export const useStakingRouteAccount = (): UseStakingRouteAccountResult => {
    const routeParams = parseStakingParams(useBackgroundRouteParams());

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
