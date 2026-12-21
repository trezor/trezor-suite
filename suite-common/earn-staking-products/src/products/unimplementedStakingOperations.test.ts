import {
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingPlan,
    mockStakingRunOnDevice,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';

import { createUnimplementedStakingOperations } from './unimplementedStakingOperations';

const stepParams = {
    account: mockStakingAccount(),
    plan: mockStakingPlan(),
    step: mockStakingStep(),
    transactions: [],
    productInfo: null,
};

describe('createUnimplementedStakingOperations', () => {
    const operations = createUnimplementedStakingOperations();

    it.each([
        {
            name: 'planOperation',
            call: () =>
                operations.planOperation({
                    account: stepParams.account,
                    position: null,
                    productInfo: null,
                    operation: 'stake',
                    options: {},
                    amount: null,
                }),
        },
        {
            name: 'composeStep',
            call: () =>
                operations.composeStep({
                    ...stepParams,
                    customFee: null,
                    feeInfo: mockStakingFeeInfo(),
                    stepOptions: {},
                }),
        },
        {
            name: 'signStep',
            call: () =>
                operations.signStep({
                    ...stepParams,
                    composedStep: mockComposedStakingStep(),
                    feeLevel: 'normal',
                    reportDetails: () => {},
                    getAccount: () => stepParams.account,
                    getTransactions: () => [],
                    runOnDevice: mockStakingRunOnDevice({ chunkify: false }),
                }),
        },
        {
            name: 'broadcastStep',
            call: () =>
                operations.broadcastStep({
                    ...stepParams,
                    composedStep: mockComposedStakingStep(),
                    feeLevel: 'normal',
                    signedStep: mockSignedStakingStep(),
                    isMevProtectionEnabled: false,
                }),
        },
    ])('rejects $name with the not-implemented code', async ({ call }) => {
        await expect(call()).rejects.toEqual(
            new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notImplemented),
        );
    });
});
