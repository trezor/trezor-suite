import {
    type ComposedStakingStep,
    type StakingCustomFee,
    type StakingFeeLevelLabel,
    type StakingProductId,
    type StakingStepKind,
    evmUnsignedTxSchema,
    getStakingProductId,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { type LidoTransactionKind, buildYieldUnsignedTransaction } from '@suite-common/wallet-core';
import { type EvmSelectedFee, type FeeLevelLabel } from '@suite-common/wallet-types';
import { fromIntegerString, fromWei } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

const LIDO_PROVIDER_ID = stakingProviderIdSchema.parse('lido');

export const getLidoProductId = (networkSymbol: NetworkSymbol): StakingProductId =>
    getStakingProductId({
        networkSymbol,
        asset: { kind: 'native' },
        providerId: LIDO_PROVIDER_ID,
        type: 'liquid',
    });

export const LIDO_STEP_BY_KIND = {
    stake: 'stake',
    approve: 'approve',
    'request-withdrawal': 'unstake',
    claim: 'withdraw',
} as const satisfies Record<LidoTransactionKind, StakingStepKind>;

export const getLidoOperation = (kind: LidoTransactionKind) =>
    kind === 'approve' ? 'unstake' : LIDO_STEP_BY_KIND[kind];

type GetLidoReviewTransactionParams = {
    composed: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    from: string;
    nonce: string;
};

// The Earn simulation and review take a serialized EVM transaction. Only the engine signs it.
export const getLidoReviewTransaction = ({
    composed,
    feeLevel,
    from,
    nonce,
}: GetLidoReviewTransactionParams) => {
    const level = composed.feeLevels[feeLevel];

    if (level?.type !== 'final' || level.feeLimit === null || level.feePerUnit === null) {
        return null;
    }

    const call = evmUnsignedTxSchema.parse(composed.unsignedTx);

    return JSON.stringify(
        buildYieldUnsignedTransaction({
            ...call,
            value: fromWei(call.value).toWei('hex'),
            gasLimit: level.feeLimit,
            feeLevel: { feePerUnit: level.feePerUnit, ...level.extras },
            from,
            nonce: Number(nonce),
        }),
    );
};

const toStakingCustomFee = (fee: EvmSelectedFee): StakingCustomFee => {
    const feeLimit = fromIntegerString(fee.gasLimit).toIntegerString();

    if (fee.type === 'legacy') {
        return { feeLimit, feePerUnit: fromWei(fee.gasPrice).toGwei('bignumber').toFixed() };
    }

    const maxFeePerGas = fromWei(fee.maxFeePerGas).toGwei('bignumber').toFixed();

    return {
        feeLimit,
        feePerUnit: maxFeePerGas,
        maxFeePerGas,
        maxPriorityFeePerGas: fromWei(fee.maxPriorityFeePerGas).toGwei('bignumber').toFixed(),
    };
};

// A preset can change while the simulation is open. Reuse its quote only when it still
// matches the selected gas limit and rates. Otherwise price exactly what the user confirmed.
export const getLidoFeeSelection = (
    composed: ComposedStakingStep,
    label: FeeLevelLabel,
    fee: EvmSelectedFee,
) => {
    const selected = toStakingCustomFee(fee);
    const level = label === 'economy' ? undefined : composed.feeLevels[label];

    if (
        label !== 'economy' &&
        level?.type === 'final' &&
        level.feeLimit === selected.feeLimit &&
        level.extras.maxFeePerGas === selected.maxFeePerGas &&
        level.extras.maxPriorityFeePerGas === selected.maxPriorityFeePerGas &&
        (fee.type !== 'legacy' || level.feePerUnit === selected.feePerUnit)
    ) {
        return { feeLevel: label };
    }

    return { feeLevel: 'custom' as const, customFee: selected };
};
