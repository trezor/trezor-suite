import { type PropsWithChildren, type ReactNode } from 'react';
import { Provider } from 'react-redux';

import { fireEvent, render } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type FeesProps } from '@suite/fees';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type ButtonProps } from '@trezor/components';
import { ServicesProvider } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { type VotingPreferenceOption } from '#src/components/earn/modals/shared/VotingDelegations/VotingPreferenceCard';

import { StakeChangeDelegateModal } from './StakeChangeDelegateModal';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';

const mockAnalytics = mockDesktopAnalytics();
const mockReport = jest.mocked(mockAnalytics.report);
const mockSubmit = jest.fn();
const mockUseChangeDelegateForm = jest.fn();
const mockVotingPreferenceCard = jest.fn();
const mockFees = jest.fn<null, [FeesProps]>(() => null);
const mockAccount = mockWalletAccount({ symbol: asNetworkSymbol('ada') });

type ModalProps = PropsWithChildren<{ bottomContent: ReactNode }>;

type VotingPreferenceCardProps = {
    options: VotingPreferenceOption[];
};

// The form as the engine lets it submit a vote that changes the delegate.
const mockChangeDelegateForm = (overrides: object = {}) =>
    mockUseChangeDelegateForm.mockReturnValue({
        methods: {},
        composedLevels: { normal: { type: 'final' } },
        selectedFee: 'normal',
        formState: { errors: {} },
        handleSubmit: (callback: () => void) => callback,
        submit: mockSubmit,
        productId: null,
        canSubmit: true,
        isSubmitting: false,
        discard: jest.fn(),
        votingOption: { type: 'abstain' },
        setVotingOption: jest.fn(),
        isCurrentDelegate: false,
        ...overrides,
    });

jest.mock('@suite/intl', () => ({ Translation: () => null }));
jest.mock('react-hook-form', () => ({
    FormProvider: ({ children }: PropsWithChildren) => children,
}));
jest.mock('@trezor/components', () => {
    const Container = ({ children }: PropsWithChildren) => children;

    return {
        Column: Container,
        Card: Container,
        Tooltip: Container,
        Banner: () => null,
        Modal: Object.assign(
            ({ bottomContent, children }: ModalProps) => (
                <>
                    {children}
                    {bottomContent}
                </>
            ),
            {
                Button: ({ onClick, isDisabled }: ButtonProps) => (
                    <button onClick={onClick} disabled={isDisabled}>
                        Submit
                    </button>
                ),
            },
        ),
    };
});
jest.mock('#src/hooks/earn/useStakingOperationSwitch', () => ({
    useStakingOperationSwitch: () => ({ isDisabled: false, message: null }),
}));
jest.mock('#src/hooks/wallet/useChangeDelegateForm', () => ({
    useChangeDelegateForm: (params: unknown) => mockUseChangeDelegateForm(params),
}));
jest.mock('#src/components/earn/modals/shared/VotingDelegations/VotingPreferenceCard', () => ({
    BASE_VOTING_PREFERENCE_OPTIONS: [
        { type: 'abstain', label: 'TR_STAKING_VOTE_ABSTAIN' },
        { type: 'everstake', label: 'TR_STAKING_VOTE_LET_EVERSTAKE_VOTE' },
        { type: 'another_drep', label: 'TR_STAKING_VOTE_CHOOSE_OWN_DREP' },
    ],
    VotingPreferenceCard: (props: VotingPreferenceCardProps) => {
        mockVotingPreferenceCard(props);

        return null;
    },
}));
jest.mock('@suite/fees', () => ({
    ...jest.requireActual('@suite/fees'),
    Fees: (props: FeesProps) => mockFees(props),
}));
jest.mock('./CurrentVotingPreference', () => ({ CurrentVotingPreference: () => null }));

type RenderOptions = {
    device?: ReturnType<typeof mockSuiteDevice>;
    /** The account as the store holds it, when the modal should look it up by key. */
    liveAccount?: Account;
};

const renderChangeDelegateModal = (
    account: Account,
    { device = mockSuiteDevice(), liveAccount }: RenderOptions = {},
) => {
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            device: { ...mockInitialAppState.device, selectedDevice: device },
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: liveAccount === undefined ? [] : [liveAccount],
            },
        },
        services: () => ({ analytics: mockAnalytics }),
    });

    return render(
        <Provider store={services.store}>
            <ServicesProvider services={services}>
                <StakeChangeDelegateModal account={account} />
            </ServicesProvider>
        </Provider>,
    );
};

beforeEach(() => {
    jest.clearAllMocks();
    mockChangeDelegateForm();
});

describe('change delegate submit', () => {
    it('waits for a vote the engine composed', () => {
        mockChangeDelegateForm({ canSubmit: false });
        const view = renderChangeDelegateModal(mockAccount);

        expect(view.getByRole('button')).toBeDisabled();
    });

    it('offers no fee to pick, since the fee of a Cardano vote is the one the network sets', () => {
        renderChangeDelegateModal(mockAccount);

        expect(mockFees.mock.lastCall?.[0].isAdjustable).toBe(false);
    });

    it('opens on the vote a cancelled signing was made for', () => {
        const { services } = createTestCompositionRoot<
            WithServices<DesktopAnalyticsDep>,
            MockSuiteState
        >({
            preloadedState: mockInitialAppState,
            services: () => ({ analytics: mockAnalytics }),
        });

        render(
            <Provider store={services.store}>
                <ServicesProvider services={services}>
                    <StakeChangeDelegateModal account={mockAccount} drep="drep_always_abstain" />
                </ServicesProvider>
            </Provider>,
        );

        expect(mockUseChangeDelegateForm).toHaveBeenLastCalledWith({
            account: mockAccount,
            drep: 'drep_always_abstain',
        });
    });
});

describe('change delegate submit analytics', () => {
    it.each([
        { device: mockSuiteDevice({ connected: true, available: true }), status: 'connected' },
        { device: mockSuiteDevice({ connected: false, available: false }), status: 'disconnected' },
        { device: mockSuiteDevice({ connected: true, available: false }), status: 'unavailable' },
    ])('reports device status before signing ($status)', ({ device, status }) => {
        const view = renderChangeDelegateModal(mockAccount, { device });

        expect(mockReport).not.toHaveBeenCalled();
        fireEvent.click(view.getByRole('button'));

        expect(mockReport).toHaveBeenCalledTimes(1);
        expect(mockReport).toHaveBeenCalledWith({
            type: 'staking/change-delegate',
            payload: {
                action: 'continue',
                step: 'change-delegate-form-modal',
                networkSymbol: 'ada',
                deviceStatus: status,
            },
        });
        expect(mockSubmit).toHaveBeenCalledTimes(1);
        const [reportOrder] = mockReport.mock.invocationCallOrder;
        const [signOrder] = mockSubmit.mock.invocationCallOrder;
        if (reportOrder === undefined || signOrder === undefined) {
            throw new Error('Missing analytics report or signing call');
        }
        expect(reportOrder).toBeLessThan(signOrder);
    });
});

describe('change delegate voting options', () => {
    // Recurring bug: https://github.com/trezor/trezor-suite/issues/31984
    it('offers every vote except the one the account already delegates to', () => {
        const everstakeVoter: Account = mockWalletAccount(
            { symbol: asNetworkSymbol('ada') },
            { misc: { staking: { drep: { drep_id: CARDANO_EVERSTAKE_DREP.bech32 } } } },
        );
        renderChangeDelegateModal(everstakeVoter);

        const [{ options }] = mockVotingPreferenceCard.mock.lastCall;
        expect(options.map((option: VotingPreferenceOption) => option.type)).toEqual([
            'abstain',
            'another_drep',
        ]);
    });

    it('reads the account as the store holds it now, not as it was when the modal opened', () => {
        const everstakeVoter: Account = mockWalletAccount(
            { symbol: asNetworkSymbol('ada') },
            { misc: { staking: { drep: { drep_id: CARDANO_EVERSTAKE_DREP.bech32 } } } },
        );
        renderChangeDelegateModal(mockAccount, { liveAccount: everstakeVoter });

        const [{ options }] = mockVotingPreferenceCard.mock.lastCall;
        expect(options.map((option: VotingPreferenceOption) => option.type)).toEqual([
            'abstain',
            'another_drep',
        ]);
    });
});
