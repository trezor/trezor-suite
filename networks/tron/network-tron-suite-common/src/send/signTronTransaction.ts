import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import { type GetTrezorConnectDep, asCoinSymbol } from '@trezor/connect-common';
import type {
    GetIsAddressChunkifiedDep,
    SignTransaction,
} from '@trezor/network-module-suite-common-types';
import * as tronUtils from '@trezor/network-tron/utils';
import type { TronNetworkSymbol } from '@trezor/network-tron-types';
import { err, ok } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { buildTransferContract, buildTriggerContract } from './buildContract';
import { resolveCalldata } from './resolveCalldata';
import { getNetworkConfig } from '../networkConfig';

export type TronSignTransactionDeps = GetTrezorBlockchainDep<'getInfo'> &
    GetTrezorConnectDep<'tronComposeTransaction' | 'tronSignTransaction'> &
    GetIsAddressChunkifiedDep;

export type TronSignTransaction = SignTransaction<TronNetworkSymbol>;

export const createTronSignTransaction =
    (deps: TronSignTransactionDeps): TronSignTransaction =>
    async (symbol, { formState, precomposedTransaction, selectedAccount, device }) => {
        if (selectedAccount.networkType !== 'tron' || 'unsignedTx' in precomposedTransaction) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Invalid network type.',
            });
        }

        const blockchainInfo = await deps.getTrezorBlockchain().getInfo({
            coin: asCoinSymbol(symbol),
            identity: selectedAccount.deviceState,
        });
        if (!blockchainInfo.success) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Failed to fetch blockchain info.',
            });
        }

        const { blockHash, blockHeight } = blockchainInfo.payload;
        const { token } = precomposedTransaction;
        const [output] = formState.outputs;

        if (!output) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Missing transaction output.',
            });
        }

        const network = getNetworkConfig(symbol);
        const decimals = token ? token.decimals : network.decimals;
        const amountInSubunits = new BigNumber(output.amount)
            .multipliedBy(new BigNumber(10).exponentiatedBy(decimals))
            .toString();

        const userCallDataHex = formState.transactionData
            ? formState.transactionData.replace(/^0x/, '')
            : '';

        const feeLimitSource = formState.feeLimit || precomposedTransaction.fee;
        const feeLimitSun =
            (token || userCallDataHex) && feeLimitSource ? Number(feeLimitSource) : undefined;

        const ownerHex = tronUtils.tronAddressToHex(selectedAccount.descriptor);
        const recipientHex = token
            ? tronUtils.tronAddressToHex(token.contract)
            : tronUtils.tronAddressToHex(output.address);

        if (!ownerHex || !recipientHex) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Invalid address checksum.',
            });
        }

        const calldata = resolveCalldata({
            token,
            outputAddress: output.address,
            amountInSubunits,
            userCallDataHex,
        });

        if ('error' in calldata) {
            return err({
                error: 'sign-transaction-failed',
                message: calldata.error,
            });
        }

        const contract =
            calldata.data !== null
                ? buildTriggerContract({ ownerHex, recipientHex, data: calldata.data })
                : buildTransferContract({ ownerHex, recipientHex, amount: amountInSubunits });

        const noteHex = formState.destinationTag
            ? Buffer.from(formState.destinationTag, 'utf8').toString('hex')
            : undefined;

        const composed = await deps.getTrezorConnect().tronComposeTransaction({
            contract,
            blockHash,
            blockHeight,
            fee_limit: feeLimitSun,
            data: noteHex || undefined,
        });

        if (!composed.success) {
            return err({
                error: 'sign-transaction-failed',
                message: composed.error.message,
            });
        }

        const { ref_block_bytes, ref_block_hash, expiration, timestamp } = composed.payload;

        const signed = await deps.getTrezorConnect().tronSignTransaction({
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            path: selectedAccount.path,
            ref_block_bytes,
            ref_block_hash,
            expiration,
            timestamp,
            fee_limit: feeLimitSun,
            data: noteHex || undefined,
            contract: [contract],
            chunkify: deps.getIsAddressChunkified(),
        });

        if (!signed.success) {
            return err({
                error: 'sign-transaction-failed',
                message: signed.error.message,
            });
        }

        if (!signed.payload.serializedTx) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Failed to serialize transaction.',
            });
        }

        return ok({ serializedTx: signed.payload.serializedTx });
    };
