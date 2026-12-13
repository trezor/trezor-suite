import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    getStakingSigningErrorCode,
} from '@suite-common/earn-staking-common';
import type { SolanaTxMeta } from '@trezor/network-solana/types';

import { getSolanaConnection, loadSolanaRuntime } from './connection';
import {
    type SolanaKitDeps,
    type SolanaSignedPayload,
    type SolanaStakingBuild,
    getSolanaBuildFailure,
    parseSolanaUnsignedTx,
} from './types';

export type SignSolanaTransactionParams = {
    account: StakingAccount;
    build: SolanaStakingBuild;
    composedStep: ComposedStakingStep;
    runOnDevice: SignStepParams['runOnDevice'];
};

const isSameTransaction = (composed: SolanaTxMeta, built: SolanaTxMeta): boolean =>
    composed.deviceAmountLamports === built.deviceAmountLamports &&
    composed.feeLamports === built.feeLamports &&
    composed.rentLamports === built.rentLamports &&
    composed.feeIncludingRentLamports === built.feeIncludingRentLamports &&
    composed.hasSplitInstruction === built.hasSplitInstruction;

export const signSolanaTransaction = async (
    { account, build, composedStep, runOnDevice }: SignSolanaTransactionParams,
    deps: SolanaKitDeps,
): Promise<SignedStakingStep> => {
    const { fee, meta } = parseSolanaUnsignedTx(composedStep.unsignedTx);
    const runtime = await loadSolanaRuntime();
    const connection = await getSolanaConnection({ account, runtime }, deps);

    const built = await build({ runtime, connection, estimatedFee: fee });

    if (!built.success) {
        const { code, isAccountStale } = getSolanaBuildFailure(built.errorCode);

        throw new StakingAdapterError(code, { isAccountStale });
    }

    if (!isSameTransaction(meta, built.solanaTxMeta)) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composedStepStale, {
            isAccountStale: true,
        });
    }

    // The meta shows the amounts, not everything the chain checks, such as a balance spent
    // elsewhere since compose: a transaction the chain would refuse is not put on the device.
    const simulationError = await runtime.simulateSerializedTransaction(
        connection,
        built.txShim.serialize(),
    );

    if (simulationError !== null) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composedStepStale, {
            isAccountStale: true,
        });
    }

    const signed = await runOnDevice(({ device, chunkify, callId }) =>
        deps.getTrezorConnect().solanaSignTransaction({
            device,
            path: account.path,
            serializedTx: built.txShim.serializeMessage(),
            chunkify,
            callId,
        }),
    );

    if (!signed.success) {
        throw new StakingAdapterError(
            getStakingSigningErrorCode({ error: signed.error.message, code: signed.error.code }),
        );
    }

    built.txShim.addSignature(runtime.address(account.descriptor), signed.payload.signature);

    const signedPayload: SolanaSignedPayload = {
        lastValidBlockHeight: built.solanaTxMeta.lastValidBlockHeight,
    };

    return { serializedTx: built.txShim.serialize(), details: null, signedPayload };
};
