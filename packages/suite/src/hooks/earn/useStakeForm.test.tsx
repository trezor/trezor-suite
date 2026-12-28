import '@suite-common/test-utils/globalOverrides';

import { type Reducer } from '@reduxjs/toolkit';
import { act, waitFor } from '@testing-library/react';

import {
    STAKING_COMPOSE_DEBOUNCE_MS,
    type StakingDep,
    getStakingCurrentStep,
    selectStakingSession,
    stakingActions,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
} from '@suite-common/earn-staking/mocks';
import { type StakingProductAdapter } from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingPlan,
    mockStakingProductAdapter,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { type QueryClientDep } from '@suite-common/react-query';
import { EarnFlow, type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { formDraftActions } from '@suite-common/wallet-core';
import { type Account, type FeeInfo, type StakeFormState } from '@suite-common/wallet-types';
import { mockCardanoStakingAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';

import { submitStakingStepThunk } from '#src/actions/wallet/staking/submitStakingStepThunk';
import {
    adaAccount,
    adaEverstakeProduct,
    amount,
    createStakingTestState,
    ethAccount,
    ethProduct,
    mockPosition,
} from '#src/components/earn/staking/stakingTestState';
import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';
import { CRYPTO_INPUT } from '#src/types/earn/earnFormFields';

import { useStakeForm } from './useStakeForm';
import { type MockSuiteState } from '../../../mocks/mockInitialAppState';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    updateFeeInfoThunk: jest.fn(() => () => Promise.resolve()),
    useFetchFeesOnce: jest.fn(),
    useRefetchFees: jest.fn(),
}));

jest.mock('#src/actions/wallet/staking/submitStakingStepThunk', () => ({
    submitStakingStepThunk: jest.fn(() => () => Promise.resolve()),
}));

const minStake = amount('100000000000000000');
const maxStake = amount('2990000000000000000');

const loadedFees: FeeInfo = {
    blockHeight: 21_000_000,
    blockTime: 12,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    levels: [{ label: 'normal', feePerUnit: '2100000000', feeLimit: '21000', blocks: 3 }],
};

type HookDeps = { services: StakingDep & QueryClientDep };

type RenderParams = {
    account?: Account;
    drep?: string;
    flow?: StakeModalFlow;
    composeStep?: StakingProductAdapter['composeStep'];
};

const renderForm = ({
    account = ethAccount,
    drep,
    flow = EarnFlow.Stake,
    composeStep = mock(() => Promise.resolve(mockComposedStakingStep())),
}: RenderParams = {}) => {
    const descriptor = account.networkType === 'cardano' ? adaEverstakeProduct : ethProduct;
    const planOperation = mock<StakingProductAdapter['planOperation']>(({ amount: planned }) =>
        Promise.resolve(
            mockStakingPlan({
                productId: descriptor.id,
                amount: planned,
                steps: [mockStakingStep()],
            }),
        ),
    );
    const adapter = mockStakingProductAdapter({
        descriptor,
        getPosition: mock(() => mockPosition(descriptor.id)),
        getAmountBounds: mock(() => ({ min: minStake, max: maxStake })),
        planOperation,
        composeStep,
    });

    const base = createStakingTestState({ accounts: [account] });
    const initialState: MockSuiteState = {
        ...base,
        wallet: {
            ...base.wallet,
            fees: {
                ...base.wallet.fees,
                [account.symbol]: { status: 'loaded', data: loadedFees },
            },
        },
    };
    const storedDrafts: StakeFormState[] = [];
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => {
        if (formDraftActions.storeDraft.match(action)) {
            storedDrafts.push(action.payload.formDraft as StakeFormState);
        }

        return {
            ...state,
            earn: { ...state.earn, staking: stakingReducer(state.earn.staking, action) },
        };
    };
    const queryClient = mockStakingQueryClient();

    const { services } = createTestCompositionRoot<HookDeps, MockSuiteState>({
        preloadedState: initialState,
        reducer,
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            queryClient,
        }),
    });

    const rendered = renderHookWithProviders(
        services,
        () => useStakeForm({ account, drep, flow }),
        { queryClient },
    );

    return { ...rendered, planOperation, storedDrafts, store: services.store };
};

type Rendered = ReturnType<typeof renderForm>;

const settle = () => act(() => jest.advanceTimersByTimeAsync(STAKING_COMPOSE_DEBOUNCE_MS));

const typeAmount = ({ result }: Rendered, value: string) =>
    act(() => {
        result.current.setValue(CRYPTO_INPUT, value, { shouldDirty: true });
        result.current.onCryptoAmountChange(value);
    });

describe('useStakeForm', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false });
        jest.mocked(submitStakingStepThunk).mockClear();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(async () => {
        // The draft save and the compose debounce still pending settle inside act.
        await act(() => jest.runOnlyPendingTimersAsync());
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('validates the amount against the bounds and the limits of the product', async () => {
        const { result } = renderForm();

        expect(result.current.amountLimits).toEqual({
            currency: 'eth',
            minCrypto: '0.1',
            maxCrypto: '2.99',
            minFiat: '300.00',
            maxFiat: '8970.00',
        });
        expect(result.current.stakingLimits?.MIN_FOR_WITHDRAWALS.toFixed()).toBe('0.01');

        await settle();
    });

    it('prices an amount within the bounds and lets it be submitted', async () => {
        const rendered = renderForm();

        typeAmount(rendered, '1');
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        expect(rendered.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({ operation: 'stake', amount: '1000000000000000000' }),
        );
        expect(rendered.result.current.composedLevels?.normal?.type).toBe('final');
    });

    it.each(['', '0.05', '2.995', '1.0000000000000000001'])(
        'plans nothing for the amount "%s", which the bounds refuse',
        async value => {
            const rendered = renderForm();

            typeAmount(rendered, value);
            await settle();

            expect(rendered.planOperation).not.toHaveBeenCalled();
            expect(rendered.result.current.canSubmit).toBe(false);
        },
    );

    it('keeps a draft of a custom fee, but not of one with a required field left empty', async () => {
        const rendered = renderForm();

        typeAmount(rendered, '1');
        await settle();
        act(() => rendered.result.current.changeFeeLevel('custom'));
        await settle();
        await waitFor(() => {
            expect(rendered.storedDrafts.at(-1)?.selectedFee).toBe('custom');
        });

        const validFeeLimit = rendered.storedDrafts.at(-1)?.feeLimit;

        expect(validFeeLimit).toBeTruthy();

        act(() => rendered.result.current.setValue('feeLimit', '', { shouldDirty: true }));
        // Past the compose the change starts and the draft save that follows it.
        await settle();
        await settle();

        expect(rendered.storedDrafts.at(-1)?.feeLimit).toBe(validFeeLimit);
    });

    it('asks for the entry period confirmation before a stake is signed', async () => {
        const rendered = renderForm();

        typeAmount(rendered, '1');
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        act(() => rendered.result.current.onSubmit());

        expect(rendered.result.current.isConfirmModalOpen).toBe(true);
        expect(submitStakingStepThunk).not.toHaveBeenCalled();

        await act(async () => {
            rendered.result.current.submit();
            await Promise.resolve();
        });

        expect(submitStakingStepThunk).toHaveBeenCalledWith({
            signRequest: expect.objectContaining({ stepId: 'stake' }),
            feeLevel: 'normal',
            stakeFlow: EarnFlow.Stake,
        });
    });

    it('submits in the flow the form was opened in, which a return to the form keeps', async () => {
        const rendered = renderForm({ account: adaAccount, flow: EarnFlow.UpdateProvider });

        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        await act(async () => {
            rendered.result.current.onSubmit();
            await Promise.resolve();
        });

        expect(submitStakingStepThunk).toHaveBeenCalledWith(
            expect.objectContaining({ stakeFlow: EarnFlow.UpdateProvider }),
        );
    });

    it('gives up a signing still in preparation when the confirmation is cancelled', async () => {
        const rendered = renderForm();
        const { result, store } = rendered;

        typeAmount(rendered, '1');
        await settle();
        await waitFor(() => {
            expect(result.current.canSubmit).toBe(true);
        });

        act(() => result.current.onSubmit());
        await act(async () => {
            result.current.submit();
            await jest.advanceTimersByTimeAsync(0);
        });

        // The submit thunk is mocked, so the signing it would start is started here, as it stands
        // while the kit prepares the transaction and has not asked the device yet.
        const submitted = jest.mocked(submitStakingStepThunk).mock.lastCall?.[0];

        if (submitted === undefined) throw new Error('Expected a submitted sign request');

        const { signRequest } = submitted;

        const getStep = () => {
            const session = selectStakingSession(store.getState(), signRequest.sessionKey);

            return session === null ? null : getStakingCurrentStep(session);
        };

        act(() => {
            store.dispatch(
                stakingActions.stepSigning({
                    sessionKey: signRequest.sessionKey,
                    stepId: signRequest.stepId,
                    attemptId: 'attempt-1',
                    feeLevel: 'normal',
                    signingStartedAt: Date.now(),
                }),
            );
        });

        expect(getStep()?.status).toBe('signing');

        act(() => result.current.closeConfirmModal());

        expect(result.current.isConfirmModalOpen).toBe(false);
        expect(getStep()?.status).toBe('composed');
    });

    it('stakes the maximum of the bounds on Max, then what the fee of the level leaves', async () => {
        const maxAfterFee = amount('2989538000000000000');
        const rendered = renderForm({
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels({
                            normal: mockStakingFinalFeeLevel({ max: maxAfterFee }),
                        }),
                    }),
                ),
            ),
        });

        act(() => rendered.result.current.setMax());

        expect(rendered.result.current.getValues(CRYPTO_INPUT)).toBe('2.99');

        await settle();
        await waitFor(() => {
            expect(rendered.result.current.getValues(CRYPTO_INPUT)).toBe('2.989538');
        });
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        expect(rendered.planOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: maxAfterFee }),
        );
    });

    it('leaves a typed amount as it is, whatever the level would leave on Max', async () => {
        const rendered = renderForm({
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels({
                            normal: mockStakingFinalFeeLevel({ max: maxStake }),
                        }),
                    }),
                ),
            ),
        });

        typeAmount(rendered, '1');
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        expect(rendered.result.current.getValues(CRYPTO_INPUT)).toBe('1');
    });

    it('plans a Cardano delegation without an amount, on the vote the form holds', async () => {
        const rendered = renderForm({ account: adaAccount });

        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        expect(rendered.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({
                operation: 'stake',
                amount: null,
                options: { drep: 'drep_always_abstain' },
            }),
        );

        await act(async () => {
            rendered.result.current.onSubmit();
            await Promise.resolve();
        });

        expect(rendered.result.current.isConfirmModalOpen).toBe(false);
        expect(submitStakingStepThunk).toHaveBeenCalledTimes(1);
    });

    it('keeps the vote a delegated Cardano key has until the user picks another', async () => {
        const rendered = renderForm({ account: mockCardanoStakingAccount('everstake') });

        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        expect(rendered.result.current.votingOption).toEqual({ type: 'current' });
        expect(rendered.planOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ options: { drep: 'current' } }),
        );

        act(() => rendered.result.current.setVotingOption({ type: 'abstain' }));
        await settle();

        await waitFor(() => {
            expect(rendered.planOperation).toHaveBeenLastCalledWith(
                expect.objectContaining({ options: { drep: 'drep_always_abstain' } }),
            );
        });
    });

    it('plans no Cardano delegation on a DRep id that is not valid', async () => {
        const rendered = renderForm({ account: adaAccount });

        act(() =>
            rendered.result.current.setVotingOption({ type: 'another_drep', drepId: 'drep1abc' }),
        );
        await settle();

        expect(rendered.result.current.canSubmit).toBe(false);
    });

    it('returns to the vote a cancelled signing was made for', async () => {
        const rendered = renderForm({ account: adaAccount, drep: 'drep_always_no_confidence' });

        await settle();
        await waitFor(() => {
            expect(rendered.result.current.canSubmit).toBe(true);
        });

        expect(rendered.result.current.votingOption).toEqual({ type: 'no_confidence' });
        expect(rendered.planOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ options: { drep: 'drep_always_no_confidence' } }),
        );
    });
});
