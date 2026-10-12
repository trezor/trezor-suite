import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useSelector } from 'react-redux';

import {
    type BlockchainRootState,
    reconnectBlockchainThunk,
    selectBlockchainBackendType,
} from '@suite-common/wallet-core';
import { selectIsBlockchainInitialized } from '@suite-native-app/app-init';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

// No other networks need managing at the moment.
const symbol: NetworkSymbol = asNetworkSymbol('btc');

export const useBlockchainConnectionManager = () => {
    const { dispatch } = useServices(injectDispatch);
    const isBlockchainInitialized = useSelector(selectIsBlockchainInitialized);

    const blockchainBackendType = useSelector((state: BlockchainRootState) =>
        selectBlockchainBackendType(state, symbol),
    );

    useEffect(() => {
        if (isBlockchainInitialized && blockchainBackendType === 'electrum') {
            // ElectrumClient tries to keep its server connection alive, which causes issues when
            // the mobile app is moved to the background. Since the app is eventually suspended and
            // the connection closed, the app later crashes when it tries to use an already closed
            // connection. So we need to manage the connection based on the app state.
            const subscription = AppState.addEventListener('change', nextAppState => {
                if (nextAppState === 'background') {
                    TrezorBlockchain.disconnect({ coin: asCoinSymbol(symbol) });
                } else if (nextAppState === 'active') {
                    dispatch(reconnectBlockchainThunk({ symbol }));
                }
            });

            return () => {
                subscription.remove();
            };
        }
    }, [blockchainBackendType, isBlockchainInitialized, dispatch]);
};
