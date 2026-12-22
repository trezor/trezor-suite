import type { DeviceState, DeviceUniquePath } from '@trezor/connect-common';

import type { StakingAccount } from './stakingAccount';
import type { StakingAccountData } from './stakingAccountData';
import type { StakingAmount } from './stakingAmount';
import type { StakingCustomFee, StakingFeeInfo, StakingFeeLevelLabel } from './stakingFeeLevels';
import type { StakingOperation, StakingOperationOptions } from './stakingOperation';
import type {
    ComposedStakingStep,
    SignedStakingStep,
    SignedStakingStepDetails,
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

export type FetchAccountDataParams = {
    account: StakingAccount & { key: string };
    abortSignal?: AbortSignal;
};

export type GetPositionParams = {
    account: StakingAccount;
    productInfo: StakingProductInfo | null;
    transactions: readonly StakingTransaction[];
    accountData?: StakingAccountData | null;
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
    productInfo: StakingProductInfo | null;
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
    transactions: readonly StakingTransaction[];
    productInfo: StakingProductInfo | null;
};

export type ComposeStepParams = StakingStepParams & {
    customFee: StakingCustomFee | null;
    /** The network's fee levels, passed to every kit; a kit that prices itself ignores them. */
    feeInfo: StakingFeeInfo;
    stepOptions: StakingOperationOptions;
};

/** What a kit's Connect call on the device takes from the engine. */
export type StakingDeviceCall = {
    device: StakingSigningDevice;
    chunkify: boolean;
    callId: string;
};

export type SignStepParams = StakingStepParams & {
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    /** Reports what the review shows during the device prompt, as the EVM nonce, before it. */
    reportDetails: (details: SignedStakingStepDetails) => void;
    /**
     * The account and its transactions as they are now, for a kit that awaits the backend before
     * it reads them: `account` and `transactions` are the state when the signing started.
     */
    getAccount: () => StakingAccount;
    getTransactions: () => readonly StakingTransaction[];
    /**
     * Runs the kit's Connect call on the device, with the device as it is once the device is free.
     * The kit does its backend work before it, so the device is held for the prompt alone; a
     * signing the user cancelled meanwhile is refused here and never reaches the device.
     */
    runOnDevice: <TResult>(
        call: (deviceCall: StakingDeviceCall) => Promise<TResult>,
    ) => Promise<TResult>;
};

export type BroadcastStepParams = StakingStepParams & {
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    signedStep: SignedStakingStep;
    isMevProtectionEnabled: boolean;
};

/** @serviceContract */
export type StakingProductAdapter = {
    descriptor: StakingProductDescriptor;
    fetchProductInfo: (params: FetchProductInfoParams) => Promise<StakingProductInfo>;
    getPosition: (params: GetPositionParams) => StakingPosition | null;
    getTransactions: (params: GetTransactionsParams) => StakingProductTransactions;
    /** Reads additional on-chain data needed to calculate the position. */
    fetchAccountData?: (params: FetchAccountDataParams) => Promise<StakingAccountData>;
    getAmountBounds: (params: GetAmountBoundsParams) => StakingAmountBounds;
    planOperation: (params: PlanOperationParams) => Promise<StakingPlan>;
    composeStep: (params: ComposeStepParams) => Promise<ComposedStakingStep>;
    signStep: (params: SignStepParams) => Promise<SignedStakingStep>;
    broadcastStep: (params: BroadcastStepParams) => Promise<StakingBroadcastResult>;
};
