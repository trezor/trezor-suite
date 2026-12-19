import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    STAKING_SIGNING_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    getStakingSigningErrorCode,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { tronTxIdFromRawData } from '@trezor/network-tron/utils';

import { type TronKitDeps, parseTronUnsignedTx, tronSignedPayloadSchema } from './types';

export type SignTronContractParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    runOnDevice: SignStepParams['runOnDevice'];
};

export const signTronContract = async (
    { account, composedStep, runOnDevice }: SignTronContractParams,
    deps: TronKitDeps,
): Promise<SignedStakingStep> => {
    const { contract } = parseTronUnsignedTx(composedStep.unsignedTx);

    const info = await deps.getTrezorBlockchain().getInfo({
        coin: asCoinSymbol(account.symbol),
        identity: account.deviceState,
    });

    if (!info.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable);
    }

    const composed = await deps.getTrezorConnect().tronComposeTransaction({
        contract,
        blockHash: info.payload.blockHash,
        blockHeight: info.payload.blockHeight,
    });

    if (!composed.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composeFailed);
    }

    const { ref_block_bytes, ref_block_hash, expiration, timestamp } = composed.payload;

    const signed = await runOnDevice(({ device, chunkify, callId }) =>
        deps.getTrezorConnect().tronSignTransaction({
            device,
            callId,
            path: account.path,
            ref_block_bytes,
            ref_block_hash,
            expiration,
            timestamp,
            contract: [contract],
            chunkify,
        }),
    );

    if (!signed.success) {
        throw new StakingAdapterError(
            getStakingSigningErrorCode({ error: signed.error.message, code: signed.error.code }),
        );
    }

    const { serializedTx, rawDataHex } = signed.payload;

    if (!serializedTx || !rawDataHex) {
        throw new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.failed);
    }

    const txid = tronTxIdFromRawData(rawDataHex);
    const signedPayload = tronSignedPayloadSchema.parse({ txid });

    return { serializedTx, details: { kind: 'tron', txid }, signedPayload };
};
