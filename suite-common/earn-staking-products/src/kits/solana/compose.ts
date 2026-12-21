import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingFeeLevel,
    type StakingStepOutput,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { SOLANA_TX_VALIDITY_MS, SOL_BASE_FEE } from '@trezor/network-solana/constants';
import type {
    Connection,
    PrepareStakeSolTxErrorCode,
    SolanaTxMeta,
} from '@trezor/network-solana/types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { getSolanaConnection, loadSolanaRuntime } from './connection';
import { getInsufficientBalanceFeeLevel } from '../feeLevels';
import { getSolanaDisplaySymbol } from './network';
import {
    type SolanaBuiltTransaction,
    type SolanaComposedFee,
    type SolanaKitBackendDeps,
    type SolanaKitBlockchainDep,
    type SolanaRuntime,
    type SolanaStakingBuild,
    type SolanaUnsignedTx,
    getSolanaBuildFailure,
    isSameSolanaSourceStakeAccounts,
    solanaComposedFeeSchema,
    solanaUnsignedTxSchema,
} from './types';
import { toStakingAmount } from '../../utils/stakingAmounts';

export type ComposeSolanaTransactionParams = {
    account: StakingAccount;
    build: SolanaStakingBuild;
    outputs: readonly StakingStepOutput[];
    /** What the operation takes from the balance besides the fee: the stake, nothing on an unstake or a withdrawal. */
    spentFromBalance: StakingAmount;
};

// The chain state refused the transaction: the form shows why, and when the stake accounts moved
// the engine refreshes the account and the form plans again from it. A refusal with no message
// to show is the kit's error, stale or not as the table says.
const toRefusedBuildStep = (
    errorCode: PrepareStakeSolTxErrorCode,
    outputs: readonly StakingStepOutput[],
): ComposedStakingStep => {
    const { code, messageId, isAccountStale } = getSolanaBuildFailure(errorCode);

    if (messageId === null) {
        throw new StakingAdapterError(code, { isAccountStale });
    }

    const normal: StakingFeeLevel = {
        type: 'error',
        error: code,
        errorMessage: { id: messageId },
        ...(isAccountStale ? { isAccountStale: true } : {}),
    };

    return { feeLevels: { normal }, outputs, unsignedTx: null, validityMs: null };
};

const getTotalSpent = (spentFromBalance: StakingAmount, meta: SolanaTxMeta): StakingAmount =>
    toStakingAmount(new BigNumber(spentFromBalance).plus(meta.feeIncludingRentLamports));

const toNotEnoughFeeLevel = (account: StakingAccount): StakingFeeLevel =>
    getInsufficientBalanceFeeLevel({
        networkDisplaySymbol: getSolanaDisplaySymbol(account.symbol),
    });

type PriceLevelParams = {
    account: StakingAccount;
    unsignedTx: SolanaUnsignedTx;
    spentFromBalance: StakingAmount;
};

const priceLevel = ({
    account,
    unsignedTx,
    spentFromBalance,
}: PriceLevelParams): StakingFeeLevel => {
    const { fee, meta } = unsignedTx;
    const totalSpent = getTotalSpent(spentFromBalance, meta);

    if (new BigNumber(totalSpent).gt(account.availableBalance)) {
        return toNotEnoughFeeLevel(account);
    }

    return {
        type: 'final',
        fee: meta.feeIncludingRentLamports,
        totalSpent,
        feePerUnit: fee.feePerUnit,
        feeLimit: fee.feeLimit ?? null,
        max: null,
        extras: {},
    };
};

type SolanaBuildParams = {
    runtime: SolanaRuntime;
    connection: Connection;
    build: SolanaStakingBuild;
    account: StakingAccount;
};

type SolanaPricedBuild =
    | { status: 'refused'; errorCode: PrepareStakeSolTxErrorCode }
    | { status: 'unestimated'; draftMeta: SolanaTxMeta }
    | { status: 'priced'; draftMeta: SolanaTxMeta; fee: SolanaComposedFee; meta: SolanaTxMeta };

type EstimateSolanaFeeParams = {
    account: StakingAccount;
    draft: SolanaBuiltTransaction;
};

const estimateSolanaFee = async (
    { account, draft }: EstimateSolanaFeeParams,
    deps: SolanaKitBlockchainDep,
): Promise<SolanaComposedFee | null> => {
    const estimate = await deps.getTrezorBlockchain().estimateFee({
        coin: asCoinSymbol(account.symbol),
        request: {
            specific: {
                data: draft.txShim.serialize(),
                ...(draft.solanaTxMeta.rentLamports === '0'
                    ? {}
                    : { newAccountProgramName: 'staking' }),
            },
        },
    });

    const level = estimate.success ? estimate.payload.levels[0] : undefined;

    // The estimate becomes the shared fee level: a rate or a limit it cannot hold is no estimate.
    const parsedFee = solanaComposedFeeSchema.safeParse({
        feePerUnit: level?.feePerUnit,
        ...(level?.feeLimit === undefined ? {} : { feeLimit: level.feeLimit }),
        ...(level?.feePerTx === undefined ? {} : { feePerTx: level.feePerTx }),
    });

    return parsedFee.success ? parsedFee.data : null;
};

const buildPriced = async (
    { runtime, connection, build, account }: SolanaBuildParams,
    deps: SolanaKitBlockchainDep,
): Promise<SolanaPricedBuild> => {
    const draft = await build({ runtime, connection });

    if (!draft.success) {
        return { status: 'refused', errorCode: draft.errorCode };
    }

    const fee = await estimateSolanaFee({ account, draft }, deps);

    if (fee === null) {
        return { status: 'unestimated', draftMeta: draft.solanaTxMeta };
    }

    const priced = await build({ runtime, connection, estimatedFee: fee });

    if (!priced.success) {
        return { status: 'refused', errorCode: priced.errorCode };
    }

    return { status: 'priced', draftMeta: draft.solanaTxMeta, fee, meta: priced.solanaTxMeta };
};

const isSameSelection = (draftMeta: SolanaTxMeta, meta: SolanaTxMeta): boolean =>
    draftMeta.deviceAmountLamports === meta.deviceAmountLamports &&
    draftMeta.rentLamports === meta.rentLamports &&
    draftMeta.hasSplitInstruction === meta.hasSplitInstruction &&
    isSameSolanaSourceStakeAccounts(draftMeta.sourceStakeAccounts, meta.sourceStakeAccounts);

const buildPricedOnStableSelection = async (
    params: SolanaBuildParams,
    deps: SolanaKitBlockchainDep,
): Promise<SolanaPricedBuild> => {
    const first = await buildPriced(params, deps);

    if (first.status !== 'priced' || isSameSelection(first.draftMeta, first.meta)) {
        return first;
    }

    const second = await buildPriced(params, deps);

    if (second.status === 'priced' && !isSameSelection(second.draftMeta, second.meta)) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.buildFailed);
    }

    return second;
};

type ToUnestimatedStepParams = {
    account: StakingAccount;
    draftMeta: SolanaTxMeta;
    outputs: readonly StakingStepOutput[];
    spentFromBalance: StakingAmount;
};

const toUnestimatedStep = ({
    account,
    draftMeta,
    outputs,
    spentFromBalance,
}: ToUnestimatedStepParams): ComposedStakingStep => {
    const minSpent = new BigNumber(spentFromBalance)
        .plus(SOL_BASE_FEE.toString())
        .plus(draftMeta.rentLamports);

    if (minSpent.lte(account.availableBalance)) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed);
    }

    return {
        feeLevels: { normal: toNotEnoughFeeLevel(account) },
        outputs,
        unsignedTx: null,
        validityMs: null,
    };
};

export const composeSolanaTransaction = async (
    { account, build, outputs, spentFromBalance }: ComposeSolanaTransactionParams,
    deps: SolanaKitBackendDeps,
): Promise<ComposedStakingStep> => {
    const runtime = await loadSolanaRuntime();
    const connection = await getSolanaConnection({ account, runtime }, deps);

    const priced = await buildPricedOnStableSelection(
        { runtime, connection, build, account },
        deps,
    );

    switch (priced.status) {
        case 'refused':
            return toRefusedBuildStep(priced.errorCode, outputs);
        case 'unestimated':
            return toUnestimatedStep({
                account,
                draftMeta: priced.draftMeta,
                outputs,
                spentFromBalance,
            });
        case 'priced': {
            const unsignedTx = solanaUnsignedTxSchema.parse({ fee: priced.fee, meta: priced.meta });

            return {
                feeLevels: { normal: priceLevel({ account, unsignedTx, spentFromBalance }) },
                outputs,
                unsignedTx,
                validityMs: SOLANA_TX_VALIDITY_MS,
            };
        }
        default:
            return exhaustive(priced);
    }
};
