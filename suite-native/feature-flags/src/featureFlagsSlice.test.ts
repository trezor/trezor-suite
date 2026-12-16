import { featureFlagsReducer, toggleFeatureFlag } from './featureFlagsSlice';

describe('featureFlagsSlice', () => {
    it('should have all feature flags disabled initially', () => {
        const initialState = featureFlagsReducer(undefined, { type: 'undefined_action' });

        expect(initialState).toEqual({
            areDebugOnlyNetworksEnabled: false,
            areExperimentalOnlyNetworksEnabled: false,
            isDebugKeysAllowed: false,
            isTradingDebugEnabled: false,
            isN4w1BackupEnabled: false,
        });
    });

    describe('toggleFeatureFlag', () => {
        it('should toggle feature flag', () => {
            const state = featureFlagsReducer(
                undefined,
                toggleFeatureFlag({ featureFlag: 'areDebugOnlyNetworksEnabled' }),
            );
            expect(state.areDebugOnlyNetworksEnabled).toEqual(true);

            const state2 = featureFlagsReducer(
                state,
                toggleFeatureFlag({ featureFlag: 'areDebugOnlyNetworksEnabled' }),
            );
            expect(state2.areDebugOnlyNetworksEnabled).toEqual(false);
        });
    });
});
