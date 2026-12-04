import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type NavigateFlowFrom } from '@suite-common/analytics';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';

type UseOpenAccountStakingParams = {
    /** Where the navigation starts, as analytics names it. */
    from: NavigateFlowFrom;
};

type OpenAccountStakingParams = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol;
};

/** Opens the staking position of the account and reports where the user went there from. */
export const useOpenAccountStaking = ({ from }: UseOpenAccountStakingParams) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    return ({ accountKey, networkSymbol }: OpenAccountStakingParams) => {
        analytics.report({
            type: events.navigateFlowEvent.name,
            payload: { action: 'navigate', type: 'earn', from, networkSymbol },
        });
        dispatch(goToStakingPositionThunk({ accountKey }));
    };
};
