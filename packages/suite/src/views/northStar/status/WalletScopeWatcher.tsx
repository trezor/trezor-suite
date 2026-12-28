import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { selectDeviceStaticSessionId } from '@suite-common/device';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { northStarActions } from '../state/northStarSlice';

/**
 * Tells the North Star state which wallet is on screen. When another wallet is selected, or this
 * one is forgotten, the state closes the dialogs and the side panel, which were about the wallet
 * that is gone. Renders nothing.
 */
export const WalletScopeWatcher = () => {
    const walletId = useSelector(selectDeviceStaticSessionId);
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        dispatch(northStarActions.enterWallet(walletId));
    }, [dispatch, walletId]);

    return null;
};
