import { type PropsWithChildren } from 'react';

import { fireEvent, screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type ButtonProps } from '@trezor/components';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { UnstakeButton } from './UnstakeButton';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const mockSubmit = jest.fn();
const mockFormContext = jest.fn();

jest.mock('@suite/intl', () => ({ Translation: () => null }));
jest.mock('@trezor/components', () => ({
    Tooltip: ({ children }: PropsWithChildren) => children,
    Modal: {
        Button: ({ onClick, isDisabled, isLoading }: ButtonProps) => (
            <button onClick={onClick} disabled={isDisabled} data-loading={isLoading}>
                Continue
            </button>
        ),
    },
}));
jest.mock('#src/hooks/earn/useStakingOperationSwitch', () => ({
    useStakingOperationSwitch: () => ({ isDisabled: false, message: null }),
}));
jest.mock('#src/hooks/earn/useWithdrawalForm', () => ({
    useWithdrawalFormContext: () => mockFormContext(),
}));

const renderButton = (isSubmitting: boolean) => {
    mockFormContext.mockReturnValue({
        account: mockWalletAccount({ symbol: asNetworkSymbol('eth') }),
        network: { symbol: asNetworkSymbol('eth') },
        productId: null,
        isComposing: false,
        isSubmitting,
        handleSubmit: (callback: () => void) => callback,
        submit: mockSubmit,
        currency: 'crypto',
        canSubmit: true,
    });

    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            device: {
                ...mockInitialAppState.device,
                selectedDevice: mockSuiteDevice({ connected: true, available: true }),
            },
        },
        services: () => ({
            analytics: mockDesktopAnalytics(mock<DesktopAnalyticsDep['analytics']['report']>()),
        }),
    });

    renderWithProviders(services, <UnstakeButton />);

    return screen.getByRole('button');
};

describe('UnstakeButton', () => {
    beforeEach(() => jest.clearAllMocks());

    it('submits the unstake the form composed', () => {
        fireEvent.click(renderButton(false));

        expect(mockSubmit).toHaveBeenCalledTimes(1);
    });

    it('takes no second click, and shows that it works, while the unstake is submitted', () => {
        const button = renderButton(true);

        fireEvent.click(button);

        expect(button).toHaveProperty('disabled', true);
        expect(button.dataset.loading).toBe('true');
        expect(mockSubmit).not.toHaveBeenCalled();
    });
});
