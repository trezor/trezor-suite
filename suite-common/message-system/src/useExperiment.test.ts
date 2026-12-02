import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { getIntegerInRangeFromString } from '@trezor/utils';

jest.mock('@trezor/utils', () => ({
    ...jest.requireActual('@trezor/utils'),
    getIntegerInRangeFromString: jest.fn((value: string, range: number) =>
        jest.requireActual('@trezor/utils').getIntegerInRangeFromString(value, range),
    ),
}));

import { createMessageSystemState } from './__fixtures__/createMessageSystemState';
import { messageSystemInitialState, prepareMessageSystemReducer } from './messageSystemReducer';
import { ExperimentId, type MessageSystemState } from './messageSystemTypes';
import { useExperiment, useIsExperimentVariantActive } from './useExperiment';

const messageSystemReducer = prepareMessageSystemReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

type State = {
    messageSystem: MessageSystemState;
    analytics: { instanceId: string | undefined };
};

const createTestServices = (
    overrides: {
        messageSystem?: MessageSystemState;
        instanceId?: string | undefined;
    } = {},
) => {
    const messageSystem = overrides.messageSystem ?? createMessageSystemState();
    // distinguish an explicit `instanceId: undefined` from an absent key
    const instanceId = 'instanceId' in overrides ? overrides.instanceId : 'test-instance-id';

    return createTestCompositionRoot<void, State>({
        reducer: combineReducers({
            messageSystem: messageSystemReducer,
            analytics: (state = { instanceId }) => state,
        }),
        preloadedState: { messageSystem } as { messageSystem: MessageSystemState },
    }).services;
};

const renderUseExperiment = (services = createTestServices()) =>
    renderHookWithStoreProvider(() => useExperiment(ExperimentId.tradingFeedbackForm), {
        services,
    });

describe('useExperiment', () => {
    it('returns undefined experiment and variant when experiment is not valid', () => {
        const services = createTestServices({ messageSystem: messageSystemInitialState });
        const { result } = renderUseExperiment(services);

        expect(result.current.experiment).toBeUndefined();
        expect(result.current.activeExperimentVariant).toBeUndefined();
    });

    it('returns undefined variant when instanceId is missing', () => {
        const services = createTestServices({ instanceId: undefined });
        const { result } = renderUseExperiment(services);

        expect(result.current.experiment).toBeDefined();
        expect(result.current.activeExperimentVariant).toBeUndefined();
    });

    it('assigns the only group when it covers 100 %', () => {
        const services = createTestServices({
            messageSystem: createMessageSystemState({
                groups: [{ variant: 'A', percentage: 100 }],
            }),
        });
        const { result } = renderUseExperiment(services);

        expect(result.current.activeExperimentVariant?.variant).toBe('A');
    });

    it.each([
        { inclusion: 0, expectedVariant: 'A' },
        { inclusion: 29, expectedVariant: 'A' },
        { inclusion: 30, expectedVariant: 'B' },
        { inclusion: 69, expectedVariant: 'B' },
        { inclusion: 70, expectedVariant: 'C' },
        { inclusion: 99, expectedVariant: 'C' },
    ])(
        'assigns variant $expectedVariant from instanceId when group assignment yields $inclusion',
        ({ inclusion, expectedVariant }) => {
            jest.mocked(getIntegerInRangeFromString).mockReturnValueOnce(inclusion);

            const services = createTestServices({
                messageSystem: createMessageSystemState({
                    groups: [
                        { variant: 'A', percentage: 30 },
                        { variant: 'B', percentage: 40 },
                        { variant: 'C', percentage: 30 },
                    ],
                }),
            });
            const { result } = renderUseExperiment(services);

            expect(result.current.activeExperimentVariant?.variant).toBe(expectedVariant);
        },
    );

    it.each([
        { inclusionOverride: 0, expectedVariant: 'A' },
        { inclusionOverride: 49, expectedVariant: 'A' },
        { inclusionOverride: 50, expectedVariant: 'B' },
        { inclusionOverride: 99, expectedVariant: 'B' },
    ])(
        'assigns variant $expectedVariant for inclusion override $inclusionOverride',
        ({ inclusionOverride, expectedVariant }) => {
            const services = createTestServices({
                messageSystem: createMessageSystemState({ inclusionOverride }),
            });
            const { result } = renderUseExperiment(services);

            expect(result.current.activeExperimentVariant?.variant).toBe(expectedVariant);
        },
    );

    it.each([
        { variantOverride: 'A', inclusionOverride: 99, expectedVariant: 'A' },
        { variantOverride: 'B', inclusionOverride: 0, expectedVariant: 'B' },
    ])(
        'assigns pinned variant $variantOverride over inclusion override $inclusionOverride',
        ({ variantOverride, inclusionOverride, expectedVariant }) => {
            const services = createTestServices({
                messageSystem: createMessageSystemState({ variantOverride, inclusionOverride }),
            });
            const { result } = renderUseExperiment(services);

            expect(result.current.activeExperimentVariant?.variant).toBe(expectedVariant);
        },
    );

    it('assigns pinned variant even when its group has 0 %', () => {
        const services = createTestServices({
            messageSystem: createMessageSystemState({
                groups: [
                    { variant: 'A', percentage: 0 },
                    { variant: 'B', percentage: 100 },
                ],
                variantOverride: 'A',
            }),
        });
        const { result } = renderUseExperiment(services);

        expect(result.current.activeExperimentVariant?.variant).toBe('A');
    });

    it('falls back to instanceId assignment when the pinned variant is not in the experiment', () => {
        const services = createTestServices({
            messageSystem: createMessageSystemState({
                groups: [{ variant: 'B', percentage: 100 }],
                variantOverride: 'A',
            }),
        });
        const { result } = renderUseExperiment(services);

        expect(result.current.activeExperimentVariant?.variant).toBe('B');
    });

    it('returns undefined variant for a pinned variant when experiment is not valid', () => {
        const services = createTestServices({
            messageSystem: {
                ...createMessageSystemState({ variantOverride: 'A' }),
                validExperiments: [],
            },
        });
        const { result } = renderUseExperiment(services);

        expect(result.current.activeExperimentVariant).toBeUndefined();
    });
});

describe('useIsExperimentVariantActive', () => {
    it('returns true when the requested variant is active', () => {
        const services = createTestServices({
            messageSystem: createMessageSystemState({
                groups: [{ variant: 'A', percentage: 100 }],
            }),
        });
        const { result } = renderHookWithStoreProvider(
            () =>
                useIsExperimentVariantActive({
                    experimentId: ExperimentId.tradingFeedbackForm,
                    variant: 'A',
                }),
            { services },
        );

        expect(result.current).toBe(true);
    });

    it('returns false when the requested variant is not active', () => {
        const services = createTestServices({
            messageSystem: createMessageSystemState({
                groups: [{ variant: 'A', percentage: 100 }],
            }),
        });
        const { result } = renderHookWithStoreProvider(
            () =>
                useIsExperimentVariantActive({
                    experimentId: ExperimentId.tradingFeedbackForm,
                    variant: 'B',
                }),
            { services },
        );

        expect(result.current).toBe(false);
    });
});
