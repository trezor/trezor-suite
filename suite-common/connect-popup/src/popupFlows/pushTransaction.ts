import { TrezorBlockchain } from '@trezor/blockchain-core';

import { CommonPopupFlow, type PopupFlowPayload } from './CommonPopupFlow';
import { describeCall, getCoinInfoOrThrow, getCoinPermissions } from '../methodInfo';

// Suite's backends broadcast the transaction.
export class PushTransaction extends CommonPopupFlow<'pushTransaction'> {
    protected getMethodInfo = async () =>
        describeCall('', getCoinPermissions('push_tx', [await getCoinInfoOrThrow(this.payload)]));

    protected callMethod(payload: PopupFlowPayload<'pushTransaction'>) {
        return TrezorBlockchain.pushTransaction(payload, { signal: this.signal });
    }
}
