import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import { type GetTrezorConnectDep, asCoinSymbol } from '@trezor/connect-common';
import type {
    GetBlockchainUrlDep,
    SignTransaction,
} from '@trezor/network-module-suite-common-types';
import stellar from '@trezor/network-stellar/runtime';
import type { StellarTransaction } from '@trezor/network-stellar/types';
import type { StellarNetworkSymbol } from '@trezor/network-stellar-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { err, ok } from '@trezor/type-utils';

import { getNetworkConfig } from '../networkConfig';

export type StellarSignTransactionDeps = GetTrezorBlockchainDep<'getAccountInfo'> &
    GetTrezorConnectDep<'stellarSignTransaction'> &
    GetBlockchainUrlDep;

export type StellarSignTransaction = SignTransaction<StellarNetworkSymbol>;

export const createStellarSignTransaction =
    (deps: StellarSignTransactionDeps): StellarSignTransaction =>
    async (
        symbol,
        { formState, precomposedTransaction, selectedAccount, device, paymentRequests },
    ) => {
        if (
            selectedAccount.networkType !== 'stellar' ||
            'unsignedTx' in precomposedTransaction ||
            selectedAccount.misc?.stellarSequence === undefined
        ) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Invalid network type.',
            });
        }

        const { outputs: signOutputs } = formState;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignOutput: (typeof signOutputs)[number] = signOutputs[0];
        const { token: sentToken } = precomposedTransaction;
        const { testnet } = getNetworkConfig(symbol);

        if (sentToken?.standard === 'STELLAR-CONTRACT') {
            const backendUrl = deps.getBlockchainUrl(selectedAccount.symbol);
            if (!backendUrl) {
                return err({
                    error: 'sign-transaction-failed',
                    message: 'Not connected to a Stellar backend.',
                });
            }

            // Composing already put the amount in the token's base units; converting the form
            // value again would have to repeat that conversion with the same decimals.
            const [composedOutput] = precomposedTransaction.outputs;
            if (!composedOutput) {
                return err({
                    error: 'sign-transaction-failed',
                    message: 'Nothing composed to sign.',
                });
            }

            const { prepareContractTokenTransfer, serializeSignedTransaction } = await stellar();

            let prepared: StellarTransaction;
            try {
                ({ transaction: prepared } = await prepareContractTokenTransfer({
                    backendUrl,
                    descriptor: selectedAccount.descriptor,
                    sequence: selectedAccount.misc.stellarSequence,
                    // What composing priced and the user approved: inclusion only, since
                    // preparing adds back the resource fee the displayed `fee` already carries.
                    inclusionFee: precomposedTransaction.feePerByte,
                    contract: sentToken.contract,
                    destination: firstSignOutput.address,
                    amount: String(composedOutput.amount),
                    isTestnet: testnet,
                }));
            } catch (error) {
                // Nothing worth asking the user to approve on the device.
                return err({
                    error: 'sign-transaction-failed',
                    message: error instanceof Error ? error.message : 'Simulation failed.',
                });
            }

            const contractResponse = await deps.getTrezorConnect().stellarSignTransaction({
                device: {
                    path: device.path,
                    instance: device.instance,
                    state: device.state,
                    useEmptyPassphrase: device.useEmptyPassphrase,
                },
                payment_req: paymentRequests?.[0],
                path: selectedAccount.path,
                xdrBase64: prepared.toXdr(),
                testnet,
            });

            if (contractResponse.success) {
                return ok({
                    serializedTx: serializeSignedTransaction(
                        prepared,
                        selectedAccount.descriptor,
                        contractResponse.payload.signature,
                    ),
                });
            }

            return err({
                error: 'sign-transaction-failed',
                errorCode: contractResponse.error.code,
                message: contractResponse.error.message,
            });
        }

        const destinationAccount = await deps.getTrezorBlockchain().getAccountInfo({
            descriptor: firstSignOutput.address,
            coin: asCoinSymbol(symbol),
        });

        const destinationActivated =
            destinationAccount.success && !destinationAccount.payload.empty;

        const { token } = precomposedTransaction;
        let asset: { type: PROTO.StellarAssetType; code?: string; issuer?: string };
        if (token) {
            const tokenContractParts = token.contract.split('-');
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const code: string = tokenContractParts[0];
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const issuer: string = tokenContractParts[1];
            asset = {
                type:
                    code.length <= 4
                        ? PROTO.StellarAssetType.ALPHANUM4
                        : PROTO.StellarAssetType.ALPHANUM12,
                code,
                issuer,
            };
        } else {
            asset = { type: PROTO.StellarAssetType.NATIVE };
        }

        const { buildSendTransaction } = await stellar();

        const transaction = buildSendTransaction({
            descriptor: selectedAccount.descriptor,
            sequence: selectedAccount.misc.stellarSequence,
            fee: precomposedTransaction.feePerByte,
            destinationActivated,
            destination: firstSignOutput.address,
            amount: firstSignOutput.amount,
            asset,
            memo: formState.destinationTag,
            isTestnet: testnet,
        });

        const xdrBase64 = transaction.toXdr();

        const response = await deps.getTrezorConnect().stellarSignTransaction({
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            payment_req: paymentRequests?.[0],
            path: selectedAccount.path,
            xdrBase64,
            testnet,
        });

        if (response.success) {
            const signature = Buffer.from(response.payload.signature, 'hex').toString('base64');
            transaction.addSignature(selectedAccount.descriptor, signature);

            return ok({ serializedTx: transaction.toEnvelope().toXdr('hex') });
        }

        return err({
            error: 'sign-transaction-failed',
            errorCode: response.error.code,
            message: response.error.message,
        });
    };
