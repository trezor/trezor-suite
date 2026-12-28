import { useStore } from 'react-redux';

import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetwork } from '@suite-common/wallet-config';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { type WalletStatusRootState, selectIsNetworkDown } from './walletStatusSelectors';

/**
 * Before a send that skips every dialog is handed to Suite's send form, says that it may not go
 * through: offline, or the network does not answer. It warns and never blocks, because the form
 * can still be filled in and has its own checks.
 */
export const useSendReadinessWarning = () => {
    // Read when the send starts: how things stand matters then, not when the hook was set up.
    const store = useStore<WalletStatusRootState>();
    const { dispatch } = useServices(injectDispatch);

    return (networkSymbol: NetworkSymbol) => {
        const state = store.getState();

        if (!selectIsSuiteOnline(state)) {
            dispatch(
                notificationsActions.addToast({
                    type: 'plain-message',
                    translationKey: 'TR_NS_SEND_OFFLINE_WARNING',
                }),
            );
        } else if (selectIsNetworkDown(state, networkSymbol)) {
            dispatch(
                notificationsActions.addToast({
                    type: 'plain-message',
                    translationKey: 'TR_NS_SEND_NETWORK_DOWN_WARNING',
                    values: { network: getNetwork(networkSymbol).name },
                }),
            );
        }
    };
};
