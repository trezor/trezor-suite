import { getNetwork } from '@suite-common/wallet-config';
import TrezorConnect from '@trezor/connect';

import { AbstractSignTransactionFlow } from './AbstractSignTransactionFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class StellarSignTransaction extends AbstractSignTransactionFlow<'stellarSignTransaction'> {
    protected getMethodInfo = () =>
        describeCall('Sign Stellar transaction', [getCoinPermission('xlm', 'sign')]);

    protected async prepareSigning() {
        // Only the XDR form can be scanned; structured operations would need re-encoding first.
        if (!('xdrBase64' in this.payload)) {
            return;
        }

        const { path, testnet } = this.payload;

        this.selectSigningAccount(path, getNetwork(testnet ? 'txlm' : 'xlm'));

        await this.simulateTransaction(TrezorConnect.stellarGetAddress, path);
    }
}
