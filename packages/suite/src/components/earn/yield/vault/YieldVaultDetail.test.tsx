import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { YieldVaultDetail } from './YieldVaultDetail';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';
import { DEVICE_STATE } from '../../dashboard/staking/earnStakingTableTestState';

jest.mock('#src/hooks/suite/useBackgroundRouteParams', () => ({
    useBackgroundRouteParams: () => ({
        symbol: 'eth',
        accountIndex: 0,
        accountType: 'normal',
    }),
}));

const NOT_EXIST = messages.TR_ACCOUNT_EXCEPTION_NOT_EXIST.defaultMessage;
const DISCOVERY_ERROR = messages.TR_ACCOUNT_EXCEPTION_DISCOVERY_ERROR.defaultMessage;

const renderDetail = (discoveryStatus: 'progress' | 'failed' | 'complete') => {
    const selectedDevice = mockSuiteDevice({
        connected: true,
        state: { staticSessionId: DEVICE_STATE },
    });
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            device: { ...mockInitialAppState.device, selectedDevice },
            wallet: {
                ...mockInitialAppState.wallet,
                discovery: {
                    [selectedDevice.path]: { status: discoveryStatus },
                } as unknown as MockSuiteState['wallet']['discovery'],
            },
        },
    });

    renderWithProviders(services, <YieldVaultDetail />);
};

describe('YieldVaultDetail without its account', () => {
    it.each([
        { discoveryStatus: 'progress', texts: [] },
        { discoveryStatus: 'failed', texts: [DISCOVERY_ERROR] },
        { discoveryStatus: 'complete', texts: [NOT_EXIST] },
    ] as const)('explains a discovery in $discoveryStatus', ({ discoveryStatus, texts }) => {
        renderDetail(discoveryStatus);

        expect([DISCOVERY_ERROR, NOT_EXIST].filter(text => screen.queryByText(text))).toEqual(
            texts,
        );
    });
});
