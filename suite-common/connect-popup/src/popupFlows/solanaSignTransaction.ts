import { getNetwork } from '@suite-common/wallet-config';
import TrezorConnect from '@trezor/connect';

import { AbstractSignTransactionFlow } from './AbstractSignTransactionFlow';
import { describeCall, getCoinPermission } from '../methodInfo';

export class SolanaSignTransaction extends AbstractSignTransactionFlow<'solanaSignTransaction'> {
    // The countdown of a blockhash runs from the start of the call, before the permission prompt.
    private readonly startedAt = Date.now();

    protected getMethodInfo = () =>
        describeCall('Sign Solana transaction', [getCoinPermission('sol', 'sign')]);

    protected async prepareSigning() {
        const { path, additionalInfo } = this.payload;

        this.selectSigningAccount(path, getNetwork(additionalInfo?.isDevnet ? 'dsol' : 'sol'));

        // Connect only describes a transaction it can decode offline; the simulation does not
        // depend on it, so a WalletConnect call still gets scanned without one.
        const described = await TrezorConnect.solanaDescribeTransaction(this.payload);
        if (described.success) {
            this.storePrecomposedTransaction({
                ...described.payload,
                createdTimestamp: described.payload.createdTimestamp && this.startedAt,
            });
        }
        await this.simulateTransaction(TrezorConnect.solanaGetAddress, path);
    }
}
