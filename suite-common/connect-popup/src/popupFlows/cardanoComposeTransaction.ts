import { selectCardanoProtocolParameters } from '@suite-common/wallet-core';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { CommonPopupFlow } from './CommonPopupFlow';

export class CardanoComposeTransaction extends CommonPopupFlow<'cardanoComposeTransaction'> {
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
