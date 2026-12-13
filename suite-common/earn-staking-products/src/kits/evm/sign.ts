import {
    type ComposedStakingStep,
    STAKING_SIGNING_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingFeeLevelLabel,
    type StakingSigningDevice,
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
import { EVM_KIT_ERROR_CODES, type EvmKitDeps, parseEvmUnsignedTx } from './types';

export type SignEvmTransactionParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    device: StakingSigningDevice;
    chunkify: boolean;
    reportDetails: SignStepParams['reportDetails'];
    getTransactions: SignStepParams['getTransactions'];
    isCancelled: SignStepParams['isCancelled'];
};

const confirmedNonceSchema = z.object({
    misc: z.object({ confirmedNonce: z.string().regex(/^\d+$/) }),
});

type ResolveEvmNonceParams = Pick<SignEvmTransactionParams, 'account' | 'getTransactions'>;

const resolveEvmNonce = async (
    { account, getTransactions }: ResolveEvmNonceParams,
    deps: EvmKitDeps,
): Promise<string> => {
    const info = await deps.getTrezorBlockchain().getAccountInfo({
        coin: asCoinSymbol(account.symbol),
        descriptor: account.descriptor,
        identity: account.deviceState,
        details: 'basic',
        confirmedNonce: true,
    });

    const confirmedNonce = info.success ? confirmedNonceSchema.safeParse(info.payload) : null;

    if (!confirmedNonce?.success) {
        throw new StakingAdapterError(EVM_KIT_ERROR_CODES.nonceUnavailable);
    }

    const ownTransactions = getTransactions().filter(transaction =>
        isEvmTransactionSignedByDescriptor(transaction.details, account.descriptor),
    );

    const { nextNonce } = getEvmNonceInfoFromOwnTransactions({
        confirmedNonce: parseInt(confirmedNonce.data.misc.confirmedNonce, 10),
        ownTransactions,
    });

    return nextNonce.toString();
};

export const signEvmTransaction = async (
    {
        account,
        composedStep,
        feeLevel,
        device,
        chunkify,
        reportDetails,
        getTransactions,
        isCancelled,
    }: SignEvmTransactionParams,
    deps: EvmKitDeps,
): Promise<SignedStakingStep> => {
    const unsignedTx = parseEvmUnsignedTx(composedStep.unsignedTx);

    if (unsignedTx.chainId !== getEvmNetwork(account.symbol).chainId) {
        throw new StakingAdapterError(EVM_KIT_ERROR_CODES.chainMismatch);
    }

    const { selectedGasLimit, rates } = getEvmSelectedFee(composedStep, feeLevel);
    const nonce = await resolveEvmNonce({ account, getTransactions }, deps);

    if (isCancelled()) {
        throw new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled);
    }

    const details = { kind: 'ethereum', nonce } as const;

    // The review shows the nonce while the device prompts for it.
    reportDetails(details);

    const signed = await deps.getTrezorConnect().ethereumSignTransaction({
        device,
        path: account.path,
        transaction: toEvmSignTransaction({
            to: unsignedTx.to,
            value: unsignedTx.value,
            data: unsignedTx.data,
            gasLimit: selectedGasLimit,
            nonce,
            chainId: unsignedTx.chainId,
            fee: rates,
        }),
        chunkify,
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
