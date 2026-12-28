import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    stakingAmountSchema,
    stakingProductIdSchema,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';

import {
    checkFixedAmount,
    checkStakeAmount,
    checkUnstakeAmount,
    checkWithdrawableAmount,
    createStakingPlanner,
    toStakingStep,
} from './stakingPlan';

const amount = (value: string) => stakingAmountSchema.parse(value);

const { balances } = mockStakingPosition();

describe('toStakingStep', () => {
    it('names the step after its payload, reviewed in the app unless told otherwise', () => {
        const payload = { kind: 'unstake', amount: amount('1') } as const;

        expect(toStakingStep(payload)).toEqual({
            id: 'unstake',
            kind: 'unstake',
            awaitConfirmation: false,
            review: 'app-and-device',
            payload,
        });
        expect(
            toStakingStep(payload, { review: 'device-only', awaitConfirmation: true }),
        ).toMatchObject({
            review: 'device-only',
            awaitConfirmation: true,
        });
    });

    it('names the flow of the step only when the product gives one', () => {
        expect(toStakingStep({ kind: 'freeze' })).not.toHaveProperty('transactionFlow');
        expect(toStakingStep({ kind: 'freeze' }, { transactionFlow: 'freeze' })).toMatchObject({
            transactionFlow: 'freeze',
        });
    });
});

describe('createStakingPlanner', () => {
    const planner = createStakingPlanner({
        productId: stakingProductIdSchema.parse('sol:sol:everstake:native'),
        operation: 'stake',
        amount: amount('1'),
    });

    it('plans the steps and the targets of the operation', async () => {
        const step = toStakingStep({ kind: 'stake' });
        const target = {
            address: 'vote-account',
            providerId: stakingProviderIdSchema.parse('everstake'),
        };

        await expect(planner.plan([step], [target])).resolves.toEqual({
            productId: 'sol:sol:everstake:native',
            operation: 'stake',
            amount: '1',
            options: {},
            steps: [step],
            targets: [target],
        });
    });

    it('refuses with the code', async () => {
        await expect(planner.refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.amountRequired),
        );
    });

    it('keeps the options of the operation and takes the amount the product fixes', async () => {
        const fixedPlanner = createStakingPlanner({
            productId: stakingProductIdSchema.parse('trx:trx:curated:native'),
            operation: 'withdraw',
            amount: null,
            options: { resource: 'energy' },
        });

        await expect(fixedPlanner.plan([], [], amount('300'))).resolves.toMatchObject({
            amount: '300',
            options: { resource: 'energy' },
        });
    });
});

describe('checkStakeAmount', () => {
    const minStakeAmount = amount('1000000000');

    it.each([
        { amount: null, code: STAKING_PRODUCT_ERROR_CODES.amountRequired },
        { amount: amount('0'), code: STAKING_PRODUCT_ERROR_CODES.amountRequired },
        { amount: amount('999999999'), code: STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum },
    ])('refuses $amount as $code', ({ amount: value, code }) => {
        expect(checkStakeAmount({ amount: value, minStakeAmount })).toEqual({
            kind: 'refused',
            code,
        });
    });

    it('accepts the minimum', () => {
        expect(checkStakeAmount({ amount: minStakeAmount, minStakeAmount })).toEqual({
            kind: 'accepted',
            amount: minStakeAmount,
        });
    });
});

describe('checkUnstakeAmount', () => {
    const position = mockStakingPosition({
        balances: { ...balances, staked: amount('5000000000') },
    });

    it.each([
        { amount: null, position, code: STAKING_PRODUCT_ERROR_CODES.amountRequired },
        {
            amount: amount('5000000001'),
            position,
            code: STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked,
        },
        {
            amount: amount('1'),
            position: null,
            code: STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked,
        },
    ])('refuses $amount as $code', ({ amount: value, position: current, code }) => {
        expect(checkUnstakeAmount({ amount: value, position: current })).toEqual({
            kind: 'refused',
            code,
        });
    });

    it('accepts the whole stake', () => {
        expect(checkUnstakeAmount({ amount: position.balances.staked, position })).toEqual({
            kind: 'accepted',
            amount: position.balances.staked,
        });
    });
});

describe('checkFixedAmount', () => {
    it.each([null, amount('5250000')])('takes the fixed amount for %p', value => {
        expect(checkFixedAmount({ amount: value, fixedAmount: amount('5250000') })).toEqual({
            kind: 'accepted',
            amount: amount('5250000'),
        });
    });

    it('refuses another amount', () => {
        expect(
            checkFixedAmount({ amount: amount('1000000'), fixedAmount: amount('5250000') }),
        ).toEqual({
            kind: 'refused',
            code: STAKING_PRODUCT_ERROR_CODES.amountFixed,
        });
    });
});

describe('checkWithdrawableAmount', () => {
    it('takes what the position says is withdrawable', () => {
        const position = mockStakingPosition({
            balances: { ...balances, withdrawable: amount('1500000000') },
        });

        expect(checkWithdrawableAmount(position)).toEqual({
            kind: 'accepted',
            amount: amount('1500000000'),
        });
    });

    it.each([null, mockStakingPosition({ balances: { ...balances, withdrawable: amount('0') } })])(
        'refuses a position with nothing to withdraw: %p',
        position => {
            expect(checkWithdrawableAmount(position)).toEqual({
                kind: 'refused',
                code: STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw,
            });
        },
    );
});
