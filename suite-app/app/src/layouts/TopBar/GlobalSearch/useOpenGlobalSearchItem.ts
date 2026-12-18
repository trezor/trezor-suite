import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { tradingActions } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { type GlobalSearchItem } from './globalSearchTypes';

/** Takes the user to what a search result stands for. */
export const useOpenGlobalSearchItem = () => {
    const { dispatch } = useServices(injectDispatch);

    return ({ target }: GlobalSearchItem) => {
        switch (target.type) {
            case 'route':
                dispatch(gotoThunk(target.payload));

                return;
            case 'trade':
                if (target.prefill) {
                    dispatch(tradingActions.setTradingFromPrefilledAccount(target.prefill));
                }

                dispatch(
                    gotoThunk({
                        routeName: `wallet-trading-${target.tradeType}`,
                        preserveParams: false,
                    }),
                );

                return;
            case 'transaction':
                dispatch(
                    openModal({
                        type: 'transaction-detail',
                        txid: target.txid,
                        descriptor: target.account.descriptor,
                        symbol: target.account.symbol,
                        deviceState: target.account.deviceState,
                        flow: 'detail',
                    }),
                );

                return;
            default:
                exhaustive(target);
        }
    };
};
