import { selectSelectedAccountSymbol } from '@suite/account';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

export const useGoToWithAnalytics = (account?: Account) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const selectedAccountSymbol = useSelector(selectSelectedAccountSymbol);
    const symbol = account?.symbol ?? selectedAccountSymbol;

    return (...[payload]: Parameters<typeof gotoThunk>) => {
        const targetSymbol =
            payload.params && 'symbol' in payload.params ? payload.params.symbol : symbol;
        if (targetSymbol) {
            analytics.report({
                type: events.accountsActionsEvent.name,
                payload: { symbol: targetSymbol, action: payload.routeName },
            });
        }
        dispatch(gotoThunk(payload));
    };
};
