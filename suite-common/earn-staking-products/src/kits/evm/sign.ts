import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingFeeLevelLabel,
    type StakingTransaction,
    getStakingSigningErrorCode,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import {
    getEvmNonceInfoFromOwnTransactions,
    isEvmTransactionSignedByDescriptor,
    toEvmSignTransaction,
} from '@trezor/network-ethereum-suite-common';
import { z } from '@trezor/zod';

import { getEvmSelectedFee } from './fee';
import { getEvmNetwork } from './network';
import { type EvmKitBlockchainDep, type EvmKitDeps, parseEvmUnsignedTx } from './types';

export type SignEvmTransactionParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    reportDetails: SignStepParams['reportDetails'];
    getTransactions: SignStepParams['getTransactions'];
    runOnDevice: SignStepParams['runOnDevice'];
    /**
     * The product's check against the backend, run beside the nonce request so the device prompt
     * waits for one round trip, not two.
     */
    verifyWhileResolvingNonce?: () => Promise<void>;
    /**
     * The product's last check, run once the device slot opens and before the nonce is reported:
     * a transaction that arrived meanwhile, while the slot was busy on mobile too, is seen here.
     */
    verifyBeforeDevice?: () => void;
};

const confirmedNonceSchema = z.object({
    misc: z.object({ confirmedNonce: z.string().regex(/^\d+$/) }),
});

const fetchConfirmedNonce = async (
    account: StakingAccount,
    deps: EvmKitBlockchainDep,
): Promise<number> => {
    const info = await deps.getTrezorBlockchain().getAccountInfo({
        coin: asCoinSymbol(account.symbol),
        descriptor: account.descriptor,
        identity: account.deviceState,
        details: 'basic',
        confirmedNonce: true,
    });

    const confirmedNonce = info.success ? confirmedNonceSchema.safeParse(info.payload) : null;

    if (!confirmedNonce?.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nonceUnavailable);
    }

    return parseInt(confirmedNonce.data.misc.confirmedNonce, 10);
};

type GetNextEvmNonceParams = {
    descriptor: string;
    confirmedNonce: number;
    transactions: readonly StakingTransaction[];
};

const getNextEvmNonce = ({
    descriptor,
    confirmedNonce,
    transactions,
}: GetNextEvmNonceParams): string =>
    getEvmNonceInfoFromOwnTransactions({
        confirmedNonce,
        ownTransactions: transactions.filter(transaction =>
            isEvmTransactionSignedByDescriptor(transaction.details, descriptor),
        ),
    }).nextNonce.toString();

export const signEvmTransaction = async (
    {
        account,
        composedStep,
        feeLevel,
        reportDetails,
        getTransactions,
        runOnDevice,
        verifyWhileResolvingNonce,
        verifyBeforeDevice,
    }: SignEvmTransactionParams,
    deps: EvmKitDeps,
): Promise<SignedStakingStep> => {
    const unsignedTx = parseEvmUnsignedTx(composedStep.unsignedTx);

    if (unsignedTx.chainId !== getEvmNetwork(account.symbol).chainId) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.chainMismatch);
    }

    const { selectedGasLimit, gasPrices } = getEvmSelectedFee(composedStep, feeLevel);

    const [, confirmedNonce] = await Promise.all([
        verifyWhileResolvingNonce?.(),
        fetchConfirmedNonce(account, deps),
    ]);

    // The callback stays synchronous up to the Connect call, so the engine's checks, the
    // product's and the nonce walk all read the state the device prompt starts from.
    const { signed, details } = await runOnDevice(({ device, chunkify, callId }) => {
        verifyBeforeDevice?.();

        // Walked once the slot opens: on mobile it may wait for another device call, and an own
        // transaction that synced meanwhile, from another wallet on the same seed, takes a nonce.
        const nonce = getNextEvmNonce({
            descriptor: account.descriptor,
            confirmedNonce,
            transactions: getTransactions(),
        });
        const nonceDetails = { kind: 'ethereum', nonce } as const;

        reportDetails(nonceDetails);

        return deps
            .getTrezorConnect()
            .ethereumSignTransaction({
                device,
                path: account.path,
                transaction: toEvmSignTransaction({
                    to: unsignedTx.to,
                    value: unsignedTx.value,
                    data: unsignedTx.data,
                    gasLimit: selectedGasLimit,
                    nonce,
                    chainId: unsignedTx.chainId,
                    gasPrices,
                }),
                chunkify,
                callId,
            })
            .then(result => ({ signed: result, details: nonceDetails }));
    });

    if (!signed.success) {
        throw new StakingAdapterError(
            getStakingSigningErrorCode({ error: signed.error.message, code: signed.error.code }),
        );
    }

    return {
        serializedTx: signed.payload.serializedTx,
        details,
    };
};
