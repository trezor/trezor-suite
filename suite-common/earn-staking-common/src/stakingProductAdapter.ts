import type { StakingAccount } from './stakingAccount';
import type { StakingAccountData } from './stakingAccountData';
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

// A read for an account is cached by the account's key and sent under its device's identity.
export type StakingPositionAccount = StakingAccount & { key: string; deviceState: string };

export type FetchAccountDataParams = {
    account: StakingPositionAccount;
};

export type GetPositionParams = {
    account: StakingAccount;
    productInfo: StakingProductInfo | null;
    transactions: readonly StakingTransaction[];
    /** What `fetchAccountData` read last; absent until it has, and for a product without it. */
    accountData?: StakingAccountData;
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
    /**
     * Reads what the position needs and the account does not carry. A product that tells its
     * position from the account alone has none.
     */
    fetchAccountData?: (params: FetchAccountDataParams) => Promise<StakingAccountData>;
    getAmountBounds: (params: GetAmountBoundsParams) => StakingAmountBounds;
    planOperation: (params: PlanOperationParams) => Promise<StakingPlan>;
    composeStep: (params: ComposeStepParams) => Promise<ComposedStakingStep>;
    signStep: (params: SignStepParams) => Promise<SignedStakingStep>;
    broadcastStep: (params: BroadcastStepParams) => Promise<StakingBroadcastResult>;
};
