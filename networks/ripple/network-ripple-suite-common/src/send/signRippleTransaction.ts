import type { GetTrezorConnectDep, RipplePayment } from '@trezor/connect-common';
import type {
    GetIsAddressChunkifiedDep,
    SignTransaction,
} from '@trezor/network-module-suite-common-types';
import { XRP_FLAG } from '@trezor/network-ripple/constants';
import type { RippleNetworkSymbol } from '@trezor/network-ripple-types';
import { err, ok } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { getNetworkConfig } from '../networkConfig';

const amountToSmallestUnit = (amount: string | null, decimals: number): string => {
    if (!amount) return '0';
    if (!decimals) return amount;

    try {
        const bn = new BigNumber(amount);
        if (bn.isNaN()) {
            return '-1';
        }

        return bn.times(10 ** decimals).toString(10);
    } catch {
        return '-1';
    }
};

export type RippleSignTransactionDeps = GetTrezorConnectDep<'rippleSignTransaction'> &
    GetIsAddressChunkifiedDep;

export type RippleSignTransaction = SignTransaction<RippleNetworkSymbol>;

export const createRippleSignTransaction =
    (deps: RippleSignTransactionDeps): RippleSignTransaction =>
    async (
        symbol,
        { formState, precomposedTransaction, selectedAccount, device, paymentRequests },
    ) => {
        if (
            selectedAccount.networkType !== 'ripple' ||
            'unsignedTx' in precomposedTransaction ||
            selectedAccount.misc?.sequence === undefined
        ) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Invalid network type.',
            });
        }

        const { outputs: signOutputs } = formState;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignOutput: (typeof signOutputs)[number] = signOutputs[0];

        const payment: RipplePayment = {
            destination: firstSignOutput.address,
            amount: amountToSmallestUnit(firstSignOutput.amount, getNetworkConfig(symbol).decimals),
        };

        if (formState.destinationTag) {
            payment.destinationTag = parseInt(formState.destinationTag, 10);
        }

        const response = await deps.getTrezorConnect().rippleSignTransaction({
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            path: selectedAccount.path,
            transaction: {
                fee: precomposedTransaction.feePerByte,
                flags: XRP_FLAG,
                sequence: selectedAccount.misc.sequence,
                payment,
            },
            payment_req: paymentRequests?.[0],
            chunkify: deps.getIsAddressChunkified(),
        });

        if (response.success) {
            return ok({ serializedTx: response.payload.serializedTx });
        }

        return err({
            error: 'sign-transaction-failed',
            errorCode: response.error.code,
            message: response.error.message,
        });
    };
