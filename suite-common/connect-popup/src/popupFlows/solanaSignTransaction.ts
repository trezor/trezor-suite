import { getNetwork } from '@suite-common/wallet-config';
import TrezorConnect from '@trezor/connect';

import { AbstractSignTransactionFlow } from './AbstractSignTransactionFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class SolanaSignTransaction extends AbstractSignTransactionFlow<'solanaSignTransaction'> {
    protected getMethodInfo = () =>
        describeCall('Sign Solana transaction', [getCoinPermission('sol', 'sign')]);

    protected async prepareSigning() {
        const { path, additionalInfo } = this.payload;

        this.selectSigningAccount(path, getNetwork(additionalInfo?.isDevnet ? 'dsol' : 'sol'));

        // Connect only describes a transaction it can decode offline; the simulation does not
        // depend on it, so a WalletConnect call still gets scanned without one.
        const described = await TrezorConnect.solanaDescribeTransaction(this.payload);
        if (described.success) {
            this.storePrecomposedTransaction(described.payload);
        }
        await this.simulateTransaction(TrezorConnect.solanaGetAddress, path);
    }
}
