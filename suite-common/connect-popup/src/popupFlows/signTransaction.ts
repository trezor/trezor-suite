import { getNetwork } from '@suite-common/wallet-config';
import { selectConsensusBranchId } from '@suite-common/wallet-core';
import { type FormOptions } from '@suite-common/wallet-types';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { getOriginalTxids, getPreviousTxids } from '@trezor/connect-common';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { AbstractSignTransactionFlow } from './AbstractSignTransactionFlow';
import { type PopupFlowPayload, type PopupFlowResponse } from './CommonPopupFlow';
import {
    describeCall,
    getBitcoinCoinInfo,
    getCoinPermissions,
    getNetworkLabel,
} from '../methodInfo';

const fetchRefTransactions = async (
    payload: PopupFlowPayload<'signTransaction'>,
    signal: AbortSignal,
) => {
    const { coin, refTxs, account, inputs, outputs, identity, version } = payload;

    if (!refTxs?.length && !account?.transactions?.length) {
        const prevTxids = getPreviousTxids(inputs, coin, { version });
        const origTxids = getOriginalTxids(inputs, outputs);
        const txs = [...prevTxids, ...origTxids];

        if (!txs.length) {
            return;
        }

        const res = await TrezorBlockchain.getRawTransactions({ coin, txs, identity }, { signal });

        if (res.success) {
            return res.payload;
        }
        if (res.error.code === 'Method_Cancel') {
            throw res.error;
        }
    }
};

export class SignTransaction extends AbstractSignTransactionFlow<'signTransaction'> {
    protected getMethodInfo = async () => {
        const { push, preauthorized, outputs } = this.payload;
        const coinInfo = await getBitcoinCoinInfo(this.payload);
        // A contact on an output makes the device show the contact's name for it; contacts are
        // Suite's own. Payloads are untrusted, so the outputs may be anything.
        const hasContactFields =
            Array.isArray(outputs) &&
            outputs.some(
                output => typeof output === 'object' && output !== null && 'contact' in output,
            );

        return describeCall(
            getNetworkLabel('Sign #NETWORK transaction', coinInfo),
            getCoinPermissions('sign', [coinInfo]).concat(
                push ? getCoinPermissions('push_tx', [coinInfo]) : [],
                // Preauthorized signing runs under the coinjoin authorization of the device session.
                preauthorized || hasContactFields ? getCoinPermissions('internal', [coinInfo]) : [],
            ),
        );
    };

    private composedTx?: PrecomposedTransactionFinal;

    // A transaction composed before the call is reviewed as it was composed.
    process(composedTx?: PrecomposedTransactionFinal) {
        this.composedTx = composedTx;

        return super.process();
    }

    protected async preCall() {
        const [transactions] = await Promise.all([
            fetchRefTransactions(this.payload, this.signal).catch(error => {
                if (error?.code === 'Method_Cancel') throw error;
                console.error('Error in Connect Popup %s hook:', this.method, error);
            }),
            super.preCall(),
        ]);
        const { account, coin, branchId } = this.payload;
        // Of Suite's networks, only Zcash takes a branch ID; firmware rejects it for the others.
        const consensusBranchId =
            coin === 'zec'
                ? selectConsensusBranchId(this.getState(), asNetworkSymbol(coin))
                : undefined;

        // Pushed by postCall instead.
        return {
            ...this.payload,
            push: false,
            account: transactions ? { ...account, transactions } : account,
            branchId: branchId ?? consensusBranchId,
        };
    }

    protected async prepareSigning() {
        const txSigningPrecomposed = this.composedTx ?? (await this.describeTransaction());
        if (!txSigningPrecomposed) return;

        const network = getNetwork(this.payload.coin as NetworkSymbol);
        if (!network) {
            throw new Error(`Network not supported`);
        }
        const accountPath = txSigningPrecomposed.inputs.find(i => i.address_n);
        if (!accountPath?.address_n) {
            throw new Error('Account not found in inputs');
        }

        this.selectSigningAccount(accountPath.address_n.slice(0, 3), network);

        // Send form options
        const options: FormOptions[] = [];
        if (this.payload.push) {
            options.push('broadcast');
        }
        if (this.payload.locktime) {
            options.push('bitcoinLocktime');
        }
        this.storePrecomposedTransaction(txSigningPrecomposed, {
            options,
            bitcoinLocktimeBlockHeight: '',
            bitcoinLocktimeDatetime: '',
        });
    }

    private async describeTransaction() {
        const described = await TrezorConnect.describeTransaction(this.payload);

        return described.success ? described.payload : undefined;
    }

    protected async postCall(response: PopupFlowResponse<'signTransaction'>) {
        const { push, coin, identity } = this.payload;

        if (push && response.success && response.payload.serializedTx) {
            const tx = response.payload.serializedTx;
            const res = await TrezorBlockchain.pushTransaction(
                { coin, identity, tx },
                { signal: this.signal },
            );

            if (!res.success) {
                // Fails the call the same way as if the signing itself failed
                throw res.error;
            }
        }

        return false;
    }
}
