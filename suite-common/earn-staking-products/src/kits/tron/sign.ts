import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    STAKING_SIGNING_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingFeeLevelLabel,
    getStakingSigningErrorCode,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { tronTxIdFromRawData } from '@trezor/network-tron/utils';

import { getTronBandwidthFee, parseTronBandwidth } from './fee';
import { type TronKitDeps, parseTronUnsignedTx } from './types';

export type SignTronContractParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    getAccount: SignStepParams['getAccount'];
    runOnDevice: SignStepParams['runOnDevice'];
    verifyBeforeDevice?: () => void;
};

export const signTronContract = async (
    {
        account,
        composedStep,
        feeLevel,
        getAccount,
        runOnDevice,
        verifyBeforeDevice,
    }: SignTronContractParams,
    deps: TronKitDeps,
): Promise<SignedStakingStep> => {
    const { contract } = parseTronUnsignedTx(composedStep.unsignedTx);
    const level = composedStep.feeLevels[feeLevel];

    if (level?.type !== 'final') {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeLevelUnavailable);
    }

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
    const bandwidth = parseTronBandwidth(composed.payload.bandwidth);

    const signed = await runOnDevice(({ device, chunkify, callId }) => {
        verifyBeforeDevice?.();

        const { fee } = getTronBandwidthFee({ account: getAccount(), bytes: bandwidth });

        if (fee !== level.fee) {
            throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composedStepStale, {
                isAccountStale: true,
            });
        }

        return deps.getTrezorConnect().tronSignTransaction({
            device,
            callId,
            path: account.path,
            ref_block_bytes,
            ref_block_hash,
            expiration,
            timestamp,
            contract: [contract],
            chunkify,
        });
    });

    if (!signed.success) {
        throw new StakingAdapterError(
            getStakingSigningErrorCode({ error: signed.error.message, code: signed.error.code }),
        );
    }

    const { serializedTx, rawDataHex } = signed.payload;

    if (!serializedTx || !rawDataHex) {
        throw new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.failed);
    }

    return { serializedTx, details: { kind: 'tron', txid: tronTxIdFromRawData(rawDataHex) } };
};
