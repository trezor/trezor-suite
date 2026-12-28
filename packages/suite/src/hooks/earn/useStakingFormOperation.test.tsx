import '@suite-common/test-utils/globalOverrides';

import { useForm } from 'react-hook-form';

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
import {
    StakingAdapterError,
    type StakingAmount,
    type StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingPlan,
    mockStakingProductAdapter,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { type QueryClientDep } from '@suite-common/react-query';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type StakeFormState } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';

import { submitStakingStepThunk } from '#src/actions/wallet/staking/submitStakingStepThunk';
import {
    amount,
    createStakingTestState,
    ethAccount,
    ethProduct,
    mockPosition,
} from '#src/components/earn/staking/stakingTestState';
import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';
import { CRYPTO_INPUT, FIAT_INPUT } from '#src/types/earn/earnFormFields';

import { useStakingFormOperation } from './useStakingFormOperation';
import { type MockSuiteState } from '../../../mocks/mockInitialAppState';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    updateFeeInfoThunk: jest.fn(() => () => Promise.resolve()),
    useFetchFeesOnce: jest.fn(),
    useRefetchFees: jest.fn(),
}));

const mockSubmitEnd = jest.fn(() => Promise.resolve());
const mockAbortSubmit = jest.fn();

jest.mock('#src/actions/wallet/staking/submitStakingStepThunk', () => ({
    submitStakingStepThunk: jest.fn(
        () => () => Object.assign(mockSubmitEnd(), { abort: mockAbortSubmit }),
    ),
}));

const oneEth = amount('1000000000000000000');
const twoEth = amount('2000000000000000000');

// The next submit stays on its way to the device until it is aborted, which settles a thunk.
const holdNextSubmit = () => {
    let endSubmit = () => {};

    mockSubmitEnd.mockReturnValueOnce(
        new Promise<void>(resolve => {
            endSubmit = resolve;
        }),
    );
    mockAbortSubmit.mockImplementationOnce(() => endSubmit());
};

const defaultValues: StakeFormState = {
    stakeType: 'stake',
    cryptoInput: '',
    fiatInput: '',
    outputs: [],
    options: ['broadcast'],
    feePerUnit: '',
    feeLimit: '',
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
};

type HarnessProps = {
    stakeAmount: StakingAmount | null;
    isEnabled: boolean;
};

type RenderParams = Partial<HarnessProps> & {
    composeStep?: StakingProductAdapter['composeStep'];
};

type HookDeps = { services: StakingDep & QueryClientDep };

const renderOperation = ({
    composeStep = mock(() => Promise.resolve(mockComposedStakingStep())),
    stakeAmount = oneEth,
    isEnabled = true,
}: RenderParams = {}) => {
    const adapter = mockStakingProductAdapter({
        descriptor: ethProduct,
        getPosition: mock(() => mockPosition(ethProduct.id)),
        planOperation: mock(({ amount: planned }) =>
            Promise.resolve(
                mockStakingPlan({
                    productId: ethProduct.id,
                    amount: planned,
                    steps: [mockStakingStep()],
                }),
            ),
        ),
        composeStep,
    });

    const base = createStakingTestState({ accounts: [ethAccount] });
    const initialState: MockSuiteState = {
        ...base,
        wallet: {
            ...base.wallet,
            fees: {
                ...base.wallet.fees,
                [ethAccount.symbol]: {
                    status: 'loaded',
                    data: {
                        blockHeight: 21_000_000,
                        blockTime: 12,
                        minFee: 1,
                        maxFee: 100,
                        minPriorityFee: 1,
                        levels: [
                            {
                                label: 'normal',
                                feePerUnit: '2100000000',
                                feeLimit: '21000',
                                blocks: 3,
                            },
                        ],
                    },
                },
            },
        },
    };
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        earn: { ...state.earn, staking: stakingReducer(state.earn.staking, action) },
    });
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
        (props: HarnessProps) => {
            const methods = useForm<StakeFormState>({ mode: 'onChange', defaultValues });
            const operation = useStakingFormOperation({
                methods,
                account: ethAccount,
                productId: ethProduct.id,
                operation: 'stake',
                amount: props.stakeAmount,
                isEnabled: props.isEnabled,
            });

            return { methods, operation };
        },
        { queryClient, initialProps: { stakeAmount, isEnabled } },
    );

    return { ...rendered, adapter, composeStep, store: services.store };
};

const settle = () => act(() => jest.advanceTimersByTimeAsync(STAKING_COMPOSE_DEBOUNCE_MS));

describe('useStakingFormOperation', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false });
        jest.mocked(submitStakingStepThunk).mockClear();
        mockAbortSubmit.mockClear();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(async () => {
        // The draft save and the compose debounce still pending settle inside act.
        await act(() => jest.runOnlyPendingTimersAsync());
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('prices the amount for the fee picker and lets the form submit', async () => {
        const { result } = renderOperation();

        await waitFor(() => {
            expect(result.current.operation.canSubmit).toBe(true);
        });

        expect(result.current.operation.composedLevels?.normal).toMatchObject({
            type: 'final',
            fee: '462000000000000',
        });
        expect(result.current.operation.selectedLevelFee).toBe('462000000000000');
        expect(result.current.operation.hasComposeError).toBe(false);
        expect(result.current.operation.isComposing).toBe(false);
    });

    it('plans nothing while the form is not ready', async () => {
        const { result, adapter } = renderOperation({ isEnabled: false });

        await settle();

        expect(adapter.planOperation).not.toHaveBeenCalled();
        expect(result.current.operation.composedLevels).toBeUndefined();
        expect(result.current.operation.canSubmit).toBe(false);
    });

    it('hands the quote of the form to the submit thunk at the selected level', async () => {
        const { result } = renderOperation();

        await waitFor(() => {
            expect(result.current.operation.canSubmit).toBe(true);
        });

        await act(async () => {
            result.current.operation.submit();
            await Promise.resolve();
        });

        expect(submitStakingStepThunk).toHaveBeenCalledWith({
            signRequest: expect.objectContaining({ stepId: 'stake' }),
            feeLevel: 'normal',
        });
        expect(result.current.operation.isSubmitting).toBe(false);
    });

    it('names a level the balance cannot pay under the amount and refuses to submit', async () => {
        const { result } = renderOperation({
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels({
                            low: mockStakingErrorFeeLevel(),
                            normal: mockStakingErrorFeeLevel(),
                            high: mockStakingErrorFeeLevel(),
                        }),
                    }),
                ),
            ),
        });

        await waitFor(() => {
            expect(result.current.methods.getFieldState(CRYPTO_INPUT).error?.type).toBe('compose');
        });

        expect(result.current.operation.canSubmit).toBe(false);
        expect(result.current.operation.hasComposeError).toBe(false);
        expect(result.current.methods.getFieldState(FIAT_INPUT).error).toBeUndefined();
    });

    it('offers a retry for a level error the form has no words for', async () => {
        const { result } = renderOperation({
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: {
                            normal: mockStakingErrorFeeLevel({
                                error: 'INVALID_SPLIT',
                                errorMessage: null,
                            }),
                        },
                    }),
                ),
            ),
        });

        await waitFor(() => {
            expect(result.current.operation.hasComposeError).toBe(true);
        });

        expect(result.current.methods.getFieldState(CRYPTO_INPUT).error).toBeUndefined();
    });

    it('offers a retry after a failed compose, and composes again on it', async () => {
        const composeStep = mock<StakingProductAdapter['composeStep']>(() =>
            Promise.resolve(mockComposedStakingStep()),
        );

        composeStep.mockRejectedValueOnce(new StakingAdapterError('fee-estimate-failed'));

        const { result } = renderOperation({ composeStep });

        await waitFor(() => {
            expect(result.current.operation.hasComposeError).toBe(true);
        });

        act(() => result.current.operation.retryPreparation());

        await waitFor(() => {
            expect(result.current.operation.canSubmit).toBe(true);
        });
        expect(result.current.operation.hasComposeError).toBe(false);
    });

    it('switches to the cheapest level the balance can pay before the user picked one', async () => {
        const { result } = renderOperation({
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels({ normal: mockStakingErrorFeeLevel() }),
                    }),
                ),
            ),
        });

        await waitFor(() => {
            expect(result.current.operation.selectedFee).toBe('low');
        });

        expect(result.current.operation.canSubmit).toBe(true);
    });

    it('composes the custom fee of the picker and shows the level it starts from meanwhile', async () => {
        const customLevel = mockStakingFinalFeeLevel({ feePerUnit: '5', feeLimit: '250000' });
        const composeStep = mock<StakingProductAdapter['composeStep']>(({ customFee }) =>
            Promise.resolve(
                mockComposedStakingStep({
                    feeLevels: mockStakingFeeLevels(
                        customFee === null ? {} : { custom: customLevel },
                    ),
                }),
            ),
        );
        const { result } = renderOperation({ composeStep });

        await waitFor(() => {
            expect(result.current.operation.canSubmit).toBe(true);
        });

        act(() => result.current.operation.changeFeeLevel('custom'));

        expect(result.current.operation.selectedFee).toBe('custom');
        expect(result.current.operation.composedLevels?.custom).toMatchObject({
            feePerByte: '2.1',
        });
        expect(result.current.operation.canSubmit).toBe(false);

        await settle();
        await waitFor(() => {
            expect(result.current.operation.canSubmit).toBe(true);
        });

        expect(composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ customFee: expect.objectContaining({ feePerUnit: '2.1' }) }),
        );
        expect(result.current.operation.composedLevels?.custom).toMatchObject({ feePerByte: '5' });
    });

    describe('with a signing in preparation', () => {
        // The submit thunk is mocked, so the signing it would start is started here, as it stands
        // while the kit prepares the transaction and has not asked the device yet.
        const renderSigning = async () => {
            const rendered = renderOperation();
            const { result, store } = rendered;

            await waitFor(() => {
                expect(result.current.operation.canSubmit).toBe(true);
            });

            await act(async () => {
                result.current.operation.submit();
                await jest.advanceTimersByTimeAsync(0);
            });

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

            return { ...rendered, signRequest, getStep };
        };

        it('gives the signing up with the session when the form is closed', async () => {
            const { result, store, signRequest } = await renderSigning();

            act(() => result.current.operation.discard());

            expect(selectStakingSession(store.getState(), signRequest.sessionKey)).toBeNull();
        });

        it('gives the signing up and keeps the quote when the user backs out of it', async () => {
            const { result, getStep } = await renderSigning();

            act(() => result.current.operation.abandonSubmit());

            expect(getStep()?.status).toBe('composed');
        });
    });

    describe('with a submit on its way to the device', () => {
        const renderSubmitted = async () => {
            const rendered = renderOperation();
            const { result } = rendered;

            await waitFor(() => {
                expect(result.current.operation.canSubmit).toBe(true);
            });

            holdNextSubmit();

            await act(async () => {
                result.current.operation.submit();
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(submitStakingStepThunk).toHaveBeenCalledTimes(1);
            expect(result.current.operation.isSubmitting).toBe(true);

            return rendered;
        };

        it('stops it when the user backs out of it', async () => {
            const { result } = await renderSubmitted();

            await act(async () => {
                result.current.operation.abandonSubmit();
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(mockAbortSubmit).toHaveBeenCalledTimes(1);
            expect(result.current.operation.isSubmitting).toBe(false);
        });

        it('stops it when the form is closed', async () => {
            const { result } = await renderSubmitted();

            await act(async () => {
                result.current.operation.discard();
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(mockAbortSubmit).toHaveBeenCalledTimes(1);
        });

        it('stops it when the amount changes, so the device is not asked for the earlier one', async () => {
            const { result, rerender } = await renderSubmitted();

            await act(async () => {
                rerender({ stakeAmount: twoEth, isEnabled: true });
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(mockAbortSubmit).toHaveBeenCalledTimes(1);
            expect(result.current.operation.isSubmitting).toBe(false);
        });

        it('stops it when another fee level is selected', async () => {
            const { result } = await renderSubmitted();

            await act(async () => {
                result.current.methods.setValue('selectedFee', 'high');
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(mockAbortSubmit).toHaveBeenCalledTimes(1);
        });

        it('keeps it while the form stays as it was submitted', async () => {
            const { result, rerender } = await renderSubmitted();

            await act(async () => {
                rerender({ stakeAmount: oneEth, isEnabled: true });
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(mockAbortSubmit).not.toHaveBeenCalled();
            expect(result.current.operation.isSubmitting).toBe(true);
        });

        it('does not submit a second time', async () => {
            const { result } = await renderSubmitted();

            await act(async () => {
                result.current.operation.submit();
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(submitStakingStepThunk).toHaveBeenCalledTimes(1);
        });
    });

    it('asks nothing of the device for a submit the user backed out of at once', async () => {
        const { result } = renderOperation();

        await waitFor(() => {
            expect(result.current.operation.canSubmit).toBe(true);
        });

        await act(async () => {
            result.current.operation.submit();
            result.current.operation.abandonSubmit();
            await jest.advanceTimersByTimeAsync(0);
        });

        expect(submitStakingStepThunk).not.toHaveBeenCalled();
        expect(result.current.operation.isSubmitting).toBe(false);
    });

    describe('with a custom fee', () => {
        const renderCustomFee = async () => {
            const customLevel = mockStakingFinalFeeLevel({ feePerUnit: '5', feeLimit: '250000' });
            const composeStep = mock<StakingProductAdapter['composeStep']>(({ customFee }) =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels(
                            customFee === null ? {} : { custom: customLevel },
                        ),
                    }),
                ),
            );
            const rendered = renderOperation({ composeStep });

            await waitFor(() => {
                expect(rendered.result.current.operation.canSubmit).toBe(true);
            });

            act(() => rendered.result.current.operation.changeFeeLevel('custom'));

            await settle();
            await waitFor(() => {
                expect(rendered.result.current.operation.canSubmit).toBe(true);
            });

            return rendered;
        };

        const submit = (operation: ReturnType<typeof useStakingFormOperation>) =>
            act(async () => {
                operation.submit();
                await jest.advanceTimersByTimeAsync(0);
            });

        it('has nothing to submit while a field the fee form requires is empty', async () => {
            const { result } = await renderCustomFee();

            expect(result.current.operation.isCustomFeeValid).toBe(true);

            act(() => result.current.methods.setValue('feeLimit', ''));

            await settle();
            await waitFor(() => {
                expect(result.current.operation.canSubmit).toBe(false);
            });

            expect(result.current.operation.isCustomFeeValid).toBe(false);

            await submit(result.current.operation);

            expect(submitStakingStepThunk).not.toHaveBeenCalled();
        });

        it('does not submit while a fee field holds an error, shown or not', async () => {
            const { result } = await renderCustomFee();

            act(() =>
                result.current.methods.setError('feeLimit', { type: 'feeLimit', message: 'low' }),
            );

            await waitFor(() => {
                expect(result.current.operation.canSubmit).toBe(false);
            });

            expect(result.current.operation.isCustomFeeValid).toBe(false);
        });

        it('checks the fee values against their rules at submit, without their inputs', async () => {
            const { result } = await renderCustomFee();

            // Above the highest rate the network takes; no input is mounted to say so.
            act(() => result.current.methods.setValue('feePerUnit', '1000'));

            await settle();
            await waitFor(() => {
                expect(result.current.operation.canSubmit).toBe(true);
            });

            await submit(result.current.operation);

            expect(submitStakingStepThunk).not.toHaveBeenCalled();
            expect(result.current.methods.getFieldState('feePerUnit').error).toBeDefined();
            expect(result.current.operation.canSubmit).toBe(false);
            expect(result.current.operation.isSubmitting).toBe(false);
        });

        it('submits a fee that passes its rules', async () => {
            const { result } = await renderCustomFee();

            await submit(result.current.operation);

            expect(submitStakingStepThunk).toHaveBeenCalledWith({
                signRequest: expect.objectContaining({ stepId: 'stake' }),
                feeLevel: 'custom',
            });
        });
    });

    it('says how much the selected level leaves to stake', async () => {
        const max = amount('9990000000000000000');
        const { result } = renderOperation({
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels({
                            normal: mockStakingFinalFeeLevel({ max }),
                        }),
                    }),
                ),
            ),
        });

        await waitFor(() => {
            expect(result.current.operation.selectedLevelMax).toBe(max);
        });
    });
});
