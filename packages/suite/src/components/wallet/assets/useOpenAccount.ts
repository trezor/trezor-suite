import { events, injectDesktopAnalytics } from '@suite/analytics';
import { gotoThunk } from '@suite/router';
import { type NavigateFlowFrom } from '@suite-common/analytics';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type UseOpenAccountParams = {
    /** Where the navigation starts, as analytics names it. */
    from: NavigateFlowFrom;
};

/** Opens an account's overview and reports where the user went there from. */
export const useOpenAccount = ({ from }: UseOpenAccountParams) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    return ({ symbol, index, accountType }: Pick<Account, 'symbol' | 'index' | 'accountType'>) => {
        analytics.report({
            type: events.navigateFlowEvent.name,
            payload: { action: 'navigate', type: 'account-detail', from, networkSymbol: symbol },
        });
        dispatch(
            gotoThunk({
                routeName: 'wallet-index',
                params: { symbol, accountIndex: index, accountType },
            }),
        );
    };
};
