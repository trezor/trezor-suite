import { type PropsWithChildren, type ReactNode } from 'react';
import { Keyboard } from 'react-native';

import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { selectIsEarnOnboardingConfirmed } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { type ActiveView } from '@suite-native/atoms';
import { deviceAuthorizationInitialState } from '@suite-native/device-authorization';
import { RootStackRoutes, type StakingPendingTxParams } from '@suite-native/navigation';
import { act, fireEvent, renderWithStoreProvider } from '@suite-native/test-utils-store';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { StakingFormScreen } from './StakingFormScreen';
import { useStakingForm } from '../../hooks/staking/useStakingForm';
import { useStakingPendingTransaction } from '../../hooks/staking/useStakingPendingTransaction';
import { type StakingPendingModal } from '../../types';

type BeforeRemoveEvent = { data: { action: { type: string } } };
type MockRouteParams = { accountKey: string; pendingTransaction?: StakingPendingTxParams };
type MockFooterProps = { isDisabled: boolean; onPress: () => void };
type MockPendingModalProps = { pendingModal: StakingPendingModal | null };
let mockRouteParams: MockRouteParams = { accountKey: 'account-key' };
const mockFieldPress = jest.fn();
const mockNavigation = {
    addListener: mock<(name: string, listener: (event: BeforeRemoveEvent) => void) => () => void>(),
    isFocused: () => true,
    navigate: jest.fn(),
};

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
    useRoute: () => ({ params: mockRouteParams }),
    useFocusEffect: jest.fn(),
}));
jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    Screen: ({ children, footer }: PropsWithChildren<{ footer: ReactNode }>) => (
        <>
            {children}
            {footer}
        </>
    ),
    ScreenHeader: () => null,
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectAccountNetworkSymbol: () => 'eth',
    selectIsEarnOnboardingConfirmed: jest.fn(),
}));
jest.mock('@suite-native/forms', () => ({
    ...jest.requireActual('@suite-native/forms'),
    Form: ({ children }: PropsWithChildren) => children,
}));
jest.mock('@suite-native/transaction-management', () => ({ FeeSelector: () => null }));
jest.mock('../../components/staking/StakingFormScreenFooter', () => ({
    StakingFormScreenFooter: ({ isDisabled, onPress }: MockFooterProps) => {
        const { Pressable } = jest.requireActual('react-native');

        return <Pressable disabled={isDisabled} onPress={onPress} testID="submit-stake" />;
    },
}));
jest.mock('../../components/staking/StakingPendingTransactionModal', () => ({
    StakingPendingTransactionModal: ({ pendingModal }: MockPendingModalProps) => {
        const { View } = jest.requireActual('react-native');

        return pendingModal ? <View testID="pending-transaction-modal" /> : null;
    },
}));
jest.mock('../../hooks/staking/useStakingForm');
jest.mock('../../hooks/staking/useStakingPendingTransaction');
jest.mock('../../components/staking/StakingNoBalanceContent', () => ({
    StakingNoBalanceContent: () => {
        const { View } = jest.requireActual('react-native');

        return <View testID="staking-no-balance" />;
    },
}));
jest.mock('../../components/earn/EarnAmountCard', () => ({ EarnAmountCard: () => null }));
jest.mock('../../components/earn/EarnOutputFields', () => ({
    EarnOutputFields: ({ onCurrencyChange }: { onCurrencyChange: (view: ActiveView) => void }) => {
        const { Pressable, Text } = jest.requireActual('react-native');

        return (
            <>
                <Pressable
                    onPress={() => {
                        mockFieldPress();
                        onCurrencyChange('secondary');
                    }}
                >
                    <Text>Fiat input</Text>
                </Pressable>
                <Pressable onPress={() => onCurrencyChange('primary')}>
                    <Text>Crypto input</Text>
                </Pressable>
            </>
        );
    },
}));

// The mocked product stakes 0.1 ETH at the least and keeps 0.01 ETH for later fees, so a stake
// starts from 0.11 ETH. Its fee buffer is lowered to 0.005 ETH so that the low balance passes the
// rule the gate used to read, the minimum stake plus the fee buffer, and fails the one it reads now.
const { limits } = mockStakingProductDescriptor();
const descriptor = mockStakingProductDescriptor({
    limits: { ...limits, feeBufferBalance: stakingAmountSchema.parse('5000000000000000') },
});
const ENOUGH_BALANCE = '1000000000000000000';
const LOW_BALANCE = '107000000000000000';

const renderStakingForm = async (isDeviceConnected = true) => {
    const services: NativeAnalyticsDep = { analytics: mockNativeAnalytics(jest.fn()) };
    const view = await renderWithStoreProvider(<StakingFormScreen />, {
        services,
        preloadedState: {
            deviceAuthorization: deviceAuthorizationInitialState,
            device: { selectedDevice: { connected: isDeviceConnected } },
            earn: { staking: mockStakingState({ platform: 'mobile', descriptors: [descriptor] }) },
        },
    });

    return {
        ...view,
        analytics: services.analytics,
        goBack: async () => {
            const listener = mockNavigation.addListener.mock.calls.at(-1)?.[1];
            if (!listener) throw new Error('Missing beforeRemove listener');
            await act(() => listener({ data: { action: { type: 'GO_BACK' } } }));
        },
    };
};

const mockStakingFormOfAccount = (availableBalance: string) =>
    jest.mocked(useStakingForm).mockReturnValue({
        account: mockWalletAccount({ symbol: asNetworkSymbol('eth'), availableBalance }),
        isFeeReady: true,
        maxAmount: '0.99',
        fees: {
            formDraft: undefined,
            formDraftKey: 'stake-account-key',
            selectedFee: 'normal',
            hasFeeEstimationError: false,
            isComposingFeeLevels: false,
            retryFeeEstimation: jest.fn(),
            updateFeeLevelThunk: jest.fn(),
        },
        form: {
            formState: { isValid: true },
            handleSubmit: (callback: () => void) => callback,
        },
    } as unknown as NonNullable<ReturnType<typeof useStakingForm>>);

beforeEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
    mockRouteParams = { accountKey: 'account-key' };
    jest.mocked(selectIsEarnOnboardingConfirmed).mockReturnValue(true);
    mockNavigation.addListener.mockReturnValue(jest.fn());
    mockStakingFormOfAccount(ENOUGH_BALANCE);
    jest.mocked(useStakingPendingTransaction).mockReturnValue({
        isSubmitted: false,
        isPending: false,
        pendingModal: null,
    });
});

describe('StakingFormScreen analytics', () => {
    it.each([true, false])(
        'reports connection state on a submit attempt (connected=%s)',
        async connected => {
            const view = await renderStakingForm(connected);
            await fireEvent.press(view.getByTestId('submit-stake'));
            expect(view.analytics.report).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'staking/stake',
                    payload: expect.objectContaining({
                        action: 'continue',
                        deviceStatus: connected ? 'connected' : 'disconnected',
                    }),
                }),
            );
        },
    );

    it.each([
        ['crypto', []],
        ['fiat', ['Fiat input']],
        ['crypto', ['Fiat input', 'Crypto input']],
    ] as const)(
        'reports the latest %s currency when the form is cancelled',
        async (currency, inputs) => {
            const view = await renderStakingForm();
            for (const input of inputs) await fireEvent.press(view.getByText(input));
            await view.goBack();
            expect(view.analytics.report).toHaveBeenCalledWith({
                type: 'staking/stake',
                payload: {
                    action: 'cancel',
                    step: 'stake-form-modal',
                    networkSymbol: 'eth',
                    currency,
                },
            });
        },
    );
});

it('shows the low-balance screen when no transaction was submitted', async () => {
    mockStakingFormOfAccount(LOW_BALANCE);
    const view = await renderStakingForm();

    expect(view.getByTestId('staking-no-balance')).toBeTruthy();
    expect(view.queryByText('Fiat input')).toBeNull();
    expect(view.queryByTestId('pending-transaction-modal')).toBeNull();

    await view.goBack();
    expect(view.analytics.report).toHaveBeenCalledTimes(1);
    expect(view.analytics.report).toHaveBeenCalledWith({
        type: 'staking/stake',
        payload: { action: 'cancel', step: 'insufficient-balance-screen', networkSymbol: 'eth' },
    });
});

it.each([
    [true, RootStackRoutes.StakingTransactionDataReview],
    [false, RootStackRoutes.EarnConsents],
])(
    'dismisses the amount keyboard before navigating (already onboarded: %s, route: %s)',
    async (isConfirmed, route) => {
        jest.mocked(selectIsEarnOnboardingConfirmed).mockReturnValue(isConfirmed);
        const dismissKeyboard = jest.spyOn(Keyboard, 'dismiss');
        const view = await renderStakingForm();

        await fireEvent.press(view.getByTestId('submit-stake'));

        expect(mockNavigation.navigate).toHaveBeenCalledWith(route, expect.anything());
        expect(dismissKeyboard.mock.invocationCallOrder[0]).toBeLessThan(
            mockNavigation.navigate.mock.invocationCallOrder[0] ?? 0,
        );
    },
);

describe('StakingFormScreen pending transaction', () => {
    const pendingTransaction: StakingPendingTxParams = {
        amountInBaseUnits: '1000000000000000000',
        submittedAt: 1_700_000_000_000,
        txid: '0xabc',
    };
    const pendingModal: StakingPendingModal = {
        bottomSheetRef: { current: null },
        isExploreDisabled: false,
        onExplorePress: mock<() => void>(),
        pendingTransaction,
    };

    beforeEach(() => {
        mockRouteParams = { accountKey: 'account-key', pendingTransaction };
        jest.mocked(useStakingPendingTransaction).mockReturnValue({
            isSubmitted: true,
            isPending: true,
            pendingModal,
        });
    });

    it('tracks the pushed transaction from the route params', async () => {
        await renderStakingForm();

        expect(useStakingPendingTransaction).toHaveBeenCalledWith({
            accountKey: 'account-key',
            pendingTransaction,
            stakeType: 'stake',
        });
    });

    it('holds the fees of the form only until the pushed transaction expires', async () => {
        await renderStakingForm();

        expect(useStakingForm).toHaveBeenLastCalledWith('account-key', true);

        jest.mocked(useStakingPendingTransaction).mockReturnValue({
            isSubmitted: false,
            isPending: false,
            pendingModal: null,
        });
        await renderStakingForm();

        expect(useStakingForm).toHaveBeenLastCalledWith('account-key', false);
    });

    it('blocks the form and shows the pending sheet', async () => {
        const view = await renderStakingForm();

        expect(view.getByTestId('pending-transaction-modal')).toBeTruthy();

        await fireEvent.press(view.getByText('Fiat input'));
        await fireEvent.press(view.getByTestId('submit-stake'));

        expect(mockFieldPress).not.toHaveBeenCalled();
        expect(view.analytics.report).not.toHaveBeenCalled();
    });

    it.each([true, false])(
        'keeps the submitted flow below the staking minimum (pending=%s)',
        async isPending => {
            mockStakingFormOfAccount(LOW_BALANCE);
            jest.mocked(useStakingPendingTransaction).mockReturnValue({
                isSubmitted: true,
                isPending,
                pendingModal: isPending ? pendingModal : null,
            });
            const view = await renderStakingForm();

            expect(view.getByText('Fiat input')).toBeTruthy();
            if (isPending) {
                expect(view.getByTestId('pending-transaction-modal')).toBeTruthy();
            }
        },
    );

    it('does not report leaving the form as a cancellation', async () => {
        const view = await renderStakingForm();
        await view.goBack();

        expect(view.analytics.report).not.toHaveBeenCalled();
    });
});
