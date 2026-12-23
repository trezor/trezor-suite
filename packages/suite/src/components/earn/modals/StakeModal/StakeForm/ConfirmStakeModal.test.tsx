import '@suite-common/test-utils/globalOverrides';

import { fireEvent, screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { ConfirmStakeModal } from './ConfirmStakeModal';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

jest.mock('@suite-common/earn-staking', () => ({
    ...jest.requireActual('@suite-common/earn-staking'),
    useNetworkStakingPeriods: () => ({ entryPeriodDays: 3 }),
}));

const CONFIRM_BUTTON = '@modal/staking/confirm-and-stake-button';

type RenderParams = {
    canSubmit?: boolean;
    isComposing?: boolean;
    isSubmitting?: boolean;
};

const renderConfirmation = ({
    canSubmit = true,
    isComposing = false,
    isSubmitting = false,
}: RenderParams = {}) => {
    const onConfirm = jest.fn();
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: mockInitialAppState,
        services: () => ({
            analytics: mockDesktopAnalytics(mock<DesktopAnalyticsDep['analytics']['report']>()),
        }),
    });

    renderWithProviders(
        services,
        <ConfirmStakeModal
            account={mockWalletAccount({ symbol: asNetworkSymbol('eth') })}
            canSubmit={canSubmit}
            isComposing={isComposing}
            isSubmitting={isSubmitting}
            onConfirm={onConfirm}
            onCancel={jest.fn()}
            flow={EarnFlow.Stake}
        />,
    );

    fireEvent.click(screen.getByTestId('@staking/acknowledge-checkbox'));

    return { onConfirm };
};

describe('ConfirmStakeModal', () => {
    it('stakes once the entry period is acknowledged', () => {
        const { onConfirm } = renderConfirmation();

        fireEvent.click(screen.getByTestId(CONFIRM_BUTTON));

        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('waits, with a spinner, while the form prices the stake again', () => {
        const { onConfirm } = renderConfirmation({ canSubmit: false, isComposing: true });

        fireEvent.click(screen.getByTestId(CONFIRM_BUTTON));

        expect(onConfirm).not.toHaveBeenCalled();
        expect(screen.queryByTestId(`${CONFIRM_BUTTON}/spinner`)).not.toBeNull();
    });

    it.each([
        { canSubmit: false, reason: 'the form has nothing to submit' },
        { isSubmitting: true, reason: 'the stake is being submitted' },
    ])('takes no click while $reason', params => {
        const { onConfirm } = renderConfirmation(params);

        fireEvent.click(screen.getByTestId(CONFIRM_BUTTON));

        expect(onConfirm).not.toHaveBeenCalled();
    });
});
