import { selectDiscoveryOverallStatus } from './selectDiscoveryOverallStatus';
import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

describe('selectDiscoveryOverallStatus', () => {
    it('waits for a device when none is selected', () => {
        expect(selectDiscoveryOverallStatus(mockInitialAppState, undefined)).toEqual({
            status: 'loading',
            type: 'waiting-for-device',
        });
    });

    it('returns the same reference while its inputs do not change', () => {
        const first = selectDiscoveryOverallStatus(mockInitialAppState, undefined);
        const unrelatedChange: MockSuiteState = {
            ...mockInitialAppState,
            flags: { ...mockInitialAppState.flags },
        };

        expect(selectDiscoveryOverallStatus(mockInitialAppState, undefined)).toBe(first);
        expect(selectDiscoveryOverallStatus(unrelatedChange, undefined)).toBe(first);
    });
});
