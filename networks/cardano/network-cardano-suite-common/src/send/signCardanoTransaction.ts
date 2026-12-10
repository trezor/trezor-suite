import type { GetTrezorConnectDep } from '@trezor/connect-common';
import type { CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type {
    GetIsAddressChunkifiedDep,
    SignTransaction,
} from '@trezor/network-module-suite-common-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { err, ok } from '@trezor/type-utils';

import { getDerivationType, getNetworkId, getProtocolMagic } from '../cardanoAddressParameters';
import { getNetworkConfig } from '../networkConfig';

export type CardanoSignTransactionDeps = GetTrezorConnectDep<'cardanoSignTransaction'> &
    GetIsAddressChunkifiedDep;

export type CardanoSignTransaction = SignTransaction<CardanoNetworkSymbol>;

export const createCardanoSignTransaction =
    (deps: CardanoSignTransactionDeps): CardanoSignTransaction =>
    async (symbol, { precomposedTransaction, selectedAccount, device, paymentRequests }) => {
        const { accountType } = selectedAccount;

        if (
            selectedAccount.networkType !== 'cardano' ||
            !('unsignedTx' in precomposedTransaction)
        ) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Account network type is not Cardano.',
            });
        }

        const payment_req = paymentRequests?.[0];

        const response = await deps.getTrezorConnect().cardanoSignTransaction({
            signingMode: PROTO.CardanoTxSigningMode.ORDINARY_TRANSACTION,
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            inputs: precomposedTransaction.inputs,
            outputs: precomposedTransaction.outputs,
            unsignedTx: precomposedTransaction.unsignedTx,
            tagCborSets: true,
            testnet: getNetworkConfig(symbol).testnet,
            protocolMagic: getProtocolMagic(symbol),
            networkId: getNetworkId(),
            fee: precomposedTransaction.fee,
            ttl: precomposedTransaction.ttl?.toString(),
            derivationType: getDerivationType(accountType),
            payment_req,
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
