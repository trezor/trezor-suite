import { selectCardanoProtocolParameters } from '@suite-common/wallet-core';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { CommonPopupFlow } from './CommonPopupFlow';
import { describeCall } from '../methodInfo';

export class CardanoComposeTransaction extends CommonPopupFlow<'cardanoComposeTransaction'> {
    protected getMethodInfo = () => describeCall('Compose Cardano transaction');

    protected preCall() {
        const { protocolParameters, testnet } = this.payload;
        const symbol = asNetworkSymbol(testnet ? 'tada' : 'ada');

        return {
            ...this.payload,
            protocolParameters:
                protocolParameters ?? selectCardanoProtocolParameters(this.getState(), symbol),
        };
    }
}
