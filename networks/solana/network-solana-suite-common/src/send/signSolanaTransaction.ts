import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import { solanaUtils } from '@trezor/blockchain-link-utils';
import {
    type GetTrezorConnectDep,
    type SolanaComposeTransaction,
    asCoinSymbol,
} from '@trezor/connect-common';
import type {
    GetIsAddressChunkifiedDep,
    SignTransaction,
    SignTransactionAccount,
} from '@trezor/network-module-suite-common-types';
import type { SolanaNetworkSymbol } from '@trezor/network-solana-types';
import { err, ok } from '@trezor/type-utils';

const getTokenTransferInfo = async (
    deps: GetTrezorBlockchainDep<'getAccountInfo'>,
    symbol: SolanaNetworkSymbol,
    account: Pick<SignTransactionAccount, 'deviceState'>,
    tokenInfo: TokenInfo | undefined,
    descriptor: string | undefined,
    serialized: boolean,
) => {
    if (!tokenInfo) {
        return { success: true as const, payload: undefined };
    }

    const payload: SolanaComposeTransaction['tokenTransfer'] = {
        mint: tokenInfo.contract,
        program: solanaUtils.tokenStandardToTokenProgramName(tokenInfo.standard),
        decimals: tokenInfo.decimals,
        accounts: tokenInfo.accounts ?? [],
        recipientAccountOwner: null,
        recipientTokenAccounts: [],
    };

    if (!descriptor || serialized) {
        return { success: true as const, payload };
    }

    const recipientAccountInfo = await deps.getTrezorBlockchain().getAccountInfo({
        descriptor,
        coin: asCoinSymbol(symbol),
        identity: account.deviceState,
    });

    if (!recipientAccountInfo.success) {
        return recipientAccountInfo;
    }

    const recipientAccountOwner = recipientAccountInfo.payload.misc?.owner ?? null;
    const recipientTokenAccounts =
        recipientAccountInfo.payload.tokens?.find(t => t.contract === tokenInfo.contract)
            ?.accounts ?? [];

    return {
        success: true as const,
        payload: { ...payload, recipientAccountOwner, recipientTokenAccounts },
    };
};

export type SolanaSignTransactionDeps = GetTrezorBlockchainDep<'getAccountInfo' | 'getInfo'> &
    GetTrezorConnectDep<'solanaComposeTransaction' | 'solanaSignTransaction'> &
    GetIsAddressChunkifiedDep;

export type SolanaSignTransaction = SignTransaction<SolanaNetworkSymbol>;

export const createSolanaSignTransaction =
    (deps: SolanaSignTransactionDeps): SolanaSignTransaction =>
    async (
        symbol,
        { formState, precomposedTransaction, selectedAccount, device, paymentRequests },
    ) => {
        if ('unsignedTx' in precomposedTransaction) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Invalid network type.',
            });
        }

        if (precomposedTransaction.feeLimit == null) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Fee limit missing.',
            });
        }

        if (selectedAccount.networkType !== 'solana') {
            return err({
                error: 'sign-transaction-failed',
                message: 'Invalid network type.',
            });
        }

        const { token } = precomposedTransaction;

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
        const { blockHash, blockHeight: lastValidBlockHeight } = blockchainInfo.payload;

        const { outputs: signOutputs } = formState;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignOutput: (typeof signOutputs)[number] = signOutputs[0];

        const toAddress = firstSignOutput.address;
        const serializedTx = formState.transactionData;
        const tokenTransferInfo = await getTokenTransferInfo(
            deps,
            symbol,
            selectedAccount,
            token,
            toAddress,
            !!serializedTx,
        );

        if (!tokenTransferInfo.success) {
            return err({
                error: 'sign-transaction-failed',
                message: tokenTransferInfo.error.message,
            });
        }

        const transaction = await deps.getTrezorConnect().solanaComposeTransaction({
            fromAddress: selectedAccount.descriptor,
            toAddress,
            amount: firstSignOutput.amount,
            tokenTransfer: tokenTransferInfo.payload,
            blockHash,
            lastValidBlockHeight,
            memo: formState.destinationTag || undefined,
            priorityFees: {
                computeUnitPrice: precomposedTransaction.feePerByte,
                computeUnitLimit: precomposedTransaction.feeLimit,
            },
            serializedTx,
        });

        if (!transaction.success) {
            return err({
                error: 'sign-transaction-failed',
                message: transaction.error.message,
            });
        }

        const payment_req = paymentRequests?.[0];

        const response = await deps.getTrezorConnect().solanaSignTransaction({
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            path: selectedAccount.path,
            serializedTx: transaction.payload.serializedTx,
            payment_req,
            serialize: true,
            additionalInfo: transaction.payload.additionalInfo.tokenAccountInfo
                ? {
                      tokenAccountsInfos: [transaction.payload.additionalInfo.tokenAccountInfo],
                  }
                : undefined,
            chunkify: deps.getIsAddressChunkified(),
        });

        if (!response.success) {
            return err({
                error: 'sign-transaction-failed',
                errorCode: response.error.code,
                message: response.error.message,
            });
        }

        return ok({ serializedTx: response.payload.serializedTx! });
    };
