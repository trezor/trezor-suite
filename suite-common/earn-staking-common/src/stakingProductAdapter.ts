import type { DeviceState, DeviceUniquePath } from '@trezor/connect-common';

import type { StakingAccount } from './stakingAccount';
import type { StakingAmount } from './stakingAmount';
import type { StakingCustomFee, StakingFeeLevelLabel } from './stakingFeeLevels';
import type { StakingOperation, StakingOperationOptions } from './stakingOperation';
import type {
    ComposedStakingStep,
    SignedStakingStep,
    StakingBroadcastResult,
    StakingPlan,
    StakingStep,
} from './stakingPlan';
import type { StakingPosition, StakingPositionTransaction } from './stakingPosition';
import type { StakingProductDescriptor } from './stakingProductDescriptor';
import type { StakingProductInfo } from './stakingProductInfo';
import { type StakingTransaction } from './stakingTransaction';

export type FetchProductInfoParams = {
    abortSignal?: AbortSignal;
};

export type GetPositionParams = {
    account: StakingAccount;
    productInfo: StakingProductInfo | null;
    transactions: readonly StakingTransaction[];
};

export type GetTransactionsParams = {
    transactions: readonly StakingTransaction[];
};

export type StakingProductTransactions = {
    transactions: readonly StakingPositionTransaction[];
    pendingTransactions: readonly StakingPositionTransaction[];
};

/**
 * Both bounds are inclusive: an amount is valid when `min <= amount <= max`.
 * When `min > max`, no amount is valid, for example a balance below the minimum stake.
 */
export type StakingAmountBounds = {
    min: StakingAmount;
    max: StakingAmount;
};

export type GetAmountBoundsParams = {
    account: StakingAccount;
    position: StakingPosition | null;
    operation: StakingOperation;
    options: StakingOperationOptions;
};

export type PlanOperationParams = GetAmountBoundsParams & {
    amount: StakingAmount | null;
};

/** The device params of a Connect signing call; the app's acquired device is assignable. */
export type StakingSigningDevice = {
    path: DeviceUniquePath;
    instance?: number;
    state?: DeviceState;
    useEmptyPassphrase?: boolean;
};

export type StakingStepParams = {
    account: StakingAccount;
    plan: StakingPlan;
    step: StakingStep;
};

export type ComposeStepParams = StakingStepParams & {
    customFee: StakingCustomFee | null;
};

export type SignStepParams = StakingStepParams & {
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
};

export type BroadcastStepParams = StakingStepParams & {
    signedStep: SignedStakingStep;
};

/** @serviceContract */
export type StakingProductAdapter = {
    descriptor: StakingProductDescriptor;
    fetchProductInfo: (params: FetchProductInfoParams) => Promise<StakingProductInfo>;
    getPosition: (params: GetPositionParams) => StakingPosition | null;
    getTransactions: (params: GetTransactionsParams) => StakingProductTransactions;
    getAmountBounds: (params: GetAmountBoundsParams) => StakingAmountBounds;
    planOperation: (params: PlanOperationParams) => Promise<StakingPlan>;
    composeStep: (params: ComposeStepParams) => Promise<ComposedStakingStep>;
    signStep: (params: SignStepParams) => Promise<SignedStakingStep>;
    broadcastStep: (params: BroadcastStepParams) => Promise<StakingBroadcastResult>;
};
