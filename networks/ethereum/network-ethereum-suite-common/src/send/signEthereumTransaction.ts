import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type {
    GetAccountTransactionsDep,
    GetIsAddressChunkifiedDep,
    SignTransaction,
    StoreResolvedEthereumNonceDep,
} from '@trezor/network-module-suite-common-types';
import { err, ok } from '@trezor/type-utils';

import { prepareEthereumTransaction } from './prepareEthereumTransaction';
import { createResolveEthereumNonce } from './resolveEthereumNonce';
import { getNetworkConfig } from '../networkConfig';

export type EthereumSignTransactionDeps = GetTrezorBlockchainDep<'getAccountInfo'> &
    GetTrezorConnectDep<'ethereumSignTransaction'> &
    GetIsAddressChunkifiedDep &
    GetAccountTransactionsDep &
    StoreResolvedEthereumNonceDep;

export type EthereumSignTransaction = SignTransaction<EthereumNetworkSymbol>;

export const createEthereumSignTransaction = (
    deps: EthereumSignTransactionDeps,
): EthereumSignTransaction => {
    const resolveEthereumNonce = createResolveEthereumNonce(deps);

    return async (
        symbol,
        { formState, precomposedTransaction, selectedAccount, device, paymentRequests },
    ) => {
        const network = getNetworkConfig(symbol);

        if (
            selectedAccount.networkType !== 'ethereum' ||
            'unsignedTx' in precomposedTransaction ||
            !network.chainId
        ) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Ethereum network mismatch.',
            });
        }

        // Re-check the backend right before signing: the confirmed nonce may have advanced since
        // the form was composed (e.g. another wallet/session spent it), so this returns the
        // next available nonce. When a custom nonce is provided, skip rbfParams so we get the
        // actual confirmed nonce for validation instead of the RBF nonce.
        const customNonce = formState.ethereumNonce;
        const { nonce: resolvedNonce, confirmedNonce } = await resolveEthereumNonce({
            selectedAccount,
            rbfParams: customNonce ? undefined : formState.rbfParams,
            accountTransactions: deps.getAccountTransactions(selectedAccount),
            fetchConfirmedNonce: true,
        });

        let nonce = resolvedNonce;
        if (customNonce) {
            if (parseInt(customNonce, 10) < parseInt(confirmedNonce, 10)) {
                return err({
                    error: 'sign-transaction-failed',
                    message: `Custom nonce ${customNonce} is below the confirmed nonce ${confirmedNonce}.`,
                });
            }
            nonce = customNonce;
        }

        // Store the exact nonce being signed so the review modal can display it without resolving
        // it again (which would race this in-progress signing).
        deps.storeResolvedEthereumNonce(nonce);

        const { outputs: signOutputs } = formState;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignOutput: (typeof signOutputs)[number] = signOutputs[0];
        const transaction = prepareEthereumTransaction({
            token: precomposedTransaction.token,
            chainId: network.chainId,
            // Use the resolved onchain address for a named input (e.g. ENS), otherwise the raw input.
            to: firstSignOutput.resolvedAddress ?? firstSignOutput.address,
            amount: firstSignOutput.amount,
            data: formState.transactionData,
            gasLimit: precomposedTransaction.feeLimit || '',
            maxFeePerGas: precomposedTransaction.maxFeePerGas,
            maxPriorityFeePerGas: precomposedTransaction.maxPriorityFeePerGas,
            gasPrice: precomposedTransaction.feePerByte,
            nonce,
            payment_req: paymentRequests?.[0],
        });

        const response = await deps.getTrezorConnect().ethereumSignTransaction({
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            path: selectedAccount.path,
            transaction,
            chunkify: deps.getIsAddressChunkified(),
        });

        if (!response.success) {
            return err({
                error: 'sign-transaction-failed',
                errorCode: response.error.code,
                message: response.error.message,
            });
        }

        return ok({ serializedTx: response.payload.serializedTx });
    };
};
