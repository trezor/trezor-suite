import '@suite-common/test-utils/globalOverrides';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { Translation, type TranslationKey } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, fireEvent, screen, testMocks } from '@suite-common/test-utils';
import { type NotificationEntry, notificationsActions } from '@suite-common/toast-notifications';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type IconComponent } from '@trezor/components';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowsDownUpIcon,
    CheckCircleIcon,
    FileCodeIcon,
    PiggyBankIcon,
} from '@trezor/icons';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { NotificationRenderer } from './NotificationRenderer';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';
import { type NotificationViewProps } from '../Notifications/NotificationGroup/NotificationList/NotificationView';

const networkIcon = mockNetworkIcon();

type LocalizedNotificationEntry = NotificationEntry<TranslationKey>;
type TradingErrorNotification = Extract<LocalizedNotificationEntry, { type: 'trading-error' }>;
type WrapNotification = Extract<LocalizedNotificationEntry, { type: 'tx-wrap' | 'tx-unwrap' }>;

const ethSymbol = asNetworkSymbol('eth');

type NotificationTestDeps = { services: DesktopAnalyticsDep };

const mockReport = jest.fn();
const analytics = mockDesktopAnalytics(mockReport);

const MessageView = ({ message, messageValues }: NotificationViewProps) => (
    <Translation id={message} values={messageValues} />
);

// Stands in for ToastNotificationView, the only view that wires `onCancel`.
const DismissableView = ({ onCancel }: NotificationViewProps & { onCancel?: () => void }) => (
    <button type="button" onClick={onCancel}>
        dismiss
    </button>
);

const ICON_NAMES = new Map<IconComponent, string>([
    [ArrowDownIcon, 'arrow-down'],
    [ArrowUpIcon, 'arrow-up'],
    [ArrowsDownUpIcon, 'arrows-down-up'],
    [CheckCircleIcon, 'check-circle'],
    [FileCodeIcon, 'file-code'],
    [PiggyBankIcon, 'piggy-bank'],
]);

const NotificationViewProbe = ({ icon, variant }: NotificationViewProps) => (
    <div
        data-testid="notification-view"
        data-variant={variant}
        data-icon={typeof icon === 'function' ? ICON_NAMES.get(icon) : undefined}
    />
);

const NotificationMessageProbe = ({ message, messageValues }: NotificationViewProps) => (
    <div data-testid="notification-view">
        <Translation id={message} values={messageValues} />
    </div>
);

type RenderNotificationParams = {
    accounts?: Account[];
    transactions?: Record<string, WalletAccountTransaction[]>;
    render?: typeof NotificationViewProbe;
};

const renderNotification = (
    notification: LocalizedNotificationEntry,
    {
        accounts = [],
        transactions = {},
        render = NotificationViewProbe,
    }: RenderNotificationParams = {},
) => {
    const { services } = createTestCompositionRoot<NotificationTestDeps, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            wallet: {
                ...mockInitialAppState.wallet,
                accounts,
                transactions: {
                    transactions,
                    phishing: {},
                    fetchStatusDetail: {},
                },
            },
        },
        serializableCheck: { ignoredActions: [] },
        services: () => ({ analytics }),
    });

    return renderWithProviders(
        { ...services, networks: { networkIcon } },
        <NotificationRenderer render={render} notification={notification} />,
    );
};
const renderTradingError = (payload: Omit<TradingErrorNotification, 'context' | 'id'>) => {
    const notification: TradingErrorNotification = { context: 'toast', id: 0, ...payload };
    const { services } = createTestCompositionRoot<NotificationTestDeps, MockSuiteState>({
        preloadedState: mockInitialAppState,
        serializableCheck: { ignoredActions: [] },
        services: () => ({ analytics }),
    });

    return renderWithProviders(
        { ...services, networks: { networkIcon } },
        <NotificationRenderer render={MessageView} notification={notification} />,
    );
};

const renderWrapToast = (payload: Omit<WrapNotification, 'context' | 'id'>) => {
    const notification = { context: 'toast', id: 0, ...payload } as WrapNotification;
    const { services } = createTestCompositionRoot<NotificationTestDeps, MockSuiteState>({
        preloadedState: mockInitialAppState,
        serializableCheck: { ignoredActions: [] },
        services: () => ({ analytics }),
    });
    renderWithProviders(
        { ...services, networks: { networkIcon } },
        <NotificationRenderer render={DismissableView} notification={notification} />,
    );

    fireEvent.click(screen.getByText('dismiss'));
};

const wrapMetadata = {
    send: { symbol: ethSymbol, displaySymbol: 'ETH', amount: '1' },
    receive: { symbol: ethSymbol, displaySymbol: 'WETH', amount: '1' },
} as const;

const wrapToastPayload = {
    type: 'tx-wrap',
    metadata: wrapMetadata,
    descriptor: '0xdescriptor',
    symbol: ethSymbol,
    txid: '0xwrap',
    amount: '1',
} as const;

describe('NotificationRenderer wrap toast dismissal', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        ['tx-wrap', 'yieldWrapEvent'],
        ['tx-unwrap', 'yieldUnwrapEvent'],
    ] as const)('reports %s dismissal as sent/close', (type, eventKey) => {
        renderWrapToast({ ...wrapToastPayload, type });

        expect(mockReport).toHaveBeenCalledWith({
            type: events[eventKey].name,
            payload: { type: 'sent', action: 'close', networkSymbol: 'eth' },
        });
    });

    it('stays silent for an in-flow yield step', () => {
        renderWrapToast({ ...wrapToastPayload, isYieldFlowStep: true });

        expect(mockReport).not.toHaveBeenCalled();
    });
});

describe('NotificationRenderer trading-error', () => {
    it('step 1: renders the structured message when data is present, ignoring the partner message', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'invalid_pair',
            values: { send: 'BTC', receive: 'ETH' },
            message: 'raw provider noise that should not be shown',
        });

        expect(
            screen.getByText('This trading pair (BTC → ETH) is not supported.'),
        ).toBeInTheDocument();
        expect(screen.queryByText(/raw provider noise/)).not.toBeInTheDocument();
    });

    it('step 1: renders the structured amount message with its range', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'invalid_amount',
            values: { min: '0.001', max: '5' },
        });

        expect(
            screen.getByText('The amount is out of range. Minimum 0.001, maximum 5.'),
        ).toBeInTheDocument();
    });

    it('step 2: appends the partner message to the per-code base when data is missing', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'invalid_amount',
            message: 'minimal amount is 0.669',
        });

        expect(
            screen.getByText(
                'The amount is out of range. Message from partner: minimal amount is 0.669',
            ),
        ).toBeInTheDocument();
    });

    it('step 2: uses the global generic base for an unknown code with a partner message', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'unknown',
            message: 'Partner system down',
        });

        expect(
            screen.getByText(
                'An unexpected error occurred. Please try again. Message from partner: Partner system down',
            ),
        ).toBeInTheDocument();
    });

    it('step 3: renders the per-code base when neither data nor partner message is present', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'invalid_amount',
        });

        expect(screen.getByText('The amount is out of range.')).toBeInTheDocument();
    });

    it('step 4: renders the global generic for an unknown code with nothing to show', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'unknown',
        });

        expect(
            screen.getByText('An unexpected error occurred. Please try again.'),
        ).toBeInTheDocument();
    });

    it('falls back to the global generic for an unrecognized error code', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'totally_unknown_code',
        });

        expect(
            screen.getByText('An unexpected error occurred. Please try again.'),
        ).toBeInTheDocument();
    });

    it('renders the base for a code without a detailed template', () => {
        renderTradingError({
            type: 'trading-error',
            errorCode: 'no_response',
        });

        expect(
            screen.getByText('No response from the exchange. Please try again.'),
        ).toBeInTheDocument();
    });
});

describe('NotificationRenderer transaction broadcasts', () => {
    const transactionPayload = {
        context: 'toast' as const,
        id: 1,
        amount: '1',
        descriptor: 'descriptor',
        symbol: asNetworkSymbol('eth'),
        txid: 'txid',
    };

    it('renders a broadcast transaction with the warning variant', () => {
        renderNotification({
            ...transactionPayload,
            type: 'tx-sent',
        });

        const notificationView = screen.getByTestId('notification-view');
        expect(notificationView).toHaveAttribute('data-variant', 'warning');
    });

    const { amount: _amount, ...earnTransactionPayload } = transactionPayload;
    const earnToastTypes = [
        'tx-staked',
        'tx-unstaked',
        'tx-claimed',
        'tx-withdrawn',
        'tx-voted',
        'tx-yield-deposit',
        'tx-yield-withdraw',
        'tx-yield-claim',
    ] as const;

    it.each(earnToastTypes)(
        'renders a pending %s with the warning variant and piggy-bank icon',
        type => {
            renderNotification({
                ...earnTransactionPayload,
                type,
                stage: 'pending',
            });

            const notificationView = screen.getByTestId('notification-view');
            expect(notificationView).toHaveAttribute('data-variant', 'warning');
            expect(notificationView).toHaveAttribute('data-icon', 'piggy-bank');
        },
    );

    it.each(earnToastTypes)(
        'renders a sped-up %s with the warning variant and piggy-bank icon',
        type => {
            renderNotification({
                ...earnTransactionPayload,
                type,
                stage: 'sped-up',
            });

            const notificationView = screen.getByTestId('notification-view');
            expect(notificationView).toHaveAttribute('data-variant', 'warning');
            expect(notificationView).toHaveAttribute('data-icon', 'piggy-bank');
        },
    );

    it.each(earnToastTypes)(
        'renders a confirmed %s with the success variant and piggy-bank icon',
        type => {
            renderNotification({
                ...earnTransactionPayload,
                type,
                stage: 'confirmed',
            });

            const notificationView = screen.getByTestId('notification-view');
            expect(notificationView).toHaveAttribute('data-variant', 'success');
            expect(notificationView).toHaveAttribute('data-icon', 'piggy-bank');
        },
    );
});

describe('NotificationRenderer transaction icons', () => {
    const LIDO_STAKING_ROUTER = '0xa88f0329c2c4ce51ba3fc619bbf44efe7120dd0d';
    const WSTETH_CONTRACT = '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0';
    const ACCOUNT_ADDRESS = '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8';

    const account = mockWalletAccount({
        symbol: ethSymbol,
        descriptor: asAccountDescriptor(ACCOUNT_ADDRESS),
    });
    // A deposit to Lido: Suite announces it as a plain send, and its list row shows it as staking.
    const lidoDeposit = testMocks.getWalletTransaction({
        symbol: ethSymbol,
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        type: 'sent',
        amount: '100000000000000',
        targets: [
            { n: 0, addresses: [LIDO_STAKING_ROUTER], isAddress: true, amount: '100000000000000' },
        ],
        tokens: [
            {
                type: 'recv',
                standard: 'ERC20',
                contract: WSTETH_CONTRACT,
                symbol: 'wstETH',
                decimals: 18,
                amount: '80662800000000',
                from: LIDO_STAKING_ROUTER,
                to: ACCOUNT_ADDRESS,
            },
        ],
        details: {
            vin: [{ n: 0, addresses: [ACCOUNT_ADDRESS], isAddress: true, isAccountOwned: true }],
            vout: [{ n: 0, addresses: [LIDO_STAKING_ROUTER], isAddress: true }],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        ethereumSpecific: { status: 1, nonce: 7, gasLimit: 21000 },
    });
    const knownTransactionPayload = {
        id: 1,
        amount: '0.0001',
        descriptor: account.descriptor,
        symbol: ethSymbol,
        txid: lidoDeposit.txid,
    };
    const store = { accounts: [account], transactions: { [account.key]: [lidoDeposit] } };

    const unknownTransactionPayload = {
        id: 1,
        amount: '1',
        descriptor: 'descriptor',
        symbol: ethSymbol,
        txid: 'txid',
    };
    const token = { standard: 'ERC20', contract: '0xtoken', symbol: 'USDC', decimals: 6 } as const;

    it.each([
        ['tx-received', 'arrow-down'],
        ['tx-confirmed', 'check-circle'],
    ] as const)('falls back to the icon of %s for a transaction it does not know', (type, icon) => {
        renderNotification({ ...unknownTransactionPayload, context: 'event', type });

        expect(screen.getByTestId('notification-view')).toHaveAttribute('data-icon', icon);
    });

    it('falls back to the icon of tx-sent for a transaction it does not know', () => {
        renderNotification({ ...unknownTransactionPayload, context: 'toast', type: 'tx-sent' });

        expect(screen.getByTestId('notification-view')).toHaveAttribute('data-icon', 'arrow-up');
    });

    it('falls back to the contract icon for an approval and a revoke it does not know', () => {
        renderNotification({
            ...unknownTransactionPayload,
            context: 'toast',
            type: 'tx-approved',
            token,
            isInfiniteApproval: true,
        });

        expect(screen.getByTestId('notification-view')).toHaveAttribute('data-icon', 'file-code');
    });

    it.each(['tx-wrap', 'tx-unwrap'] as const)(
        'falls back to the swap icon for a %s it does not know',
        type => {
            renderNotification({
                ...unknownTransactionPayload,
                context: 'toast',
                type,
                metadata: wrapMetadata,
            });

            expect(screen.getByTestId('notification-view')).toHaveAttribute(
                'data-icon',
                'arrows-down-up',
            );
        },
    );

    it('shows the icon of the list row of a transaction it knows', () => {
        renderNotification(
            { ...knownTransactionPayload, context: 'toast', type: 'tx-sent' },
            store,
        );

        expect(screen.getByTestId('notification-view')).toHaveAttribute('data-icon', 'piggy-bank');
    });

    it('keeps the check of a confirmation of a transaction it knows', () => {
        renderNotification(
            { ...knownTransactionPayload, context: 'event', type: 'tx-confirmed' },
            store,
        );

        expect(screen.getByTestId('notification-view')).toHaveAttribute(
            'data-icon',
            'check-circle',
        );
    });
});

describe('NotificationRenderer passphrase mismatch errors', () => {
    it.each([
        ['verify-address-error', 'Address verification error'],
        ['sign-tx-error', 'Transaction signing error'],
    ] as const)('renders %s with the passphrase mismatch message', (type, prefix) => {
        renderNotification(
            { context: 'toast', id: 0, type, error: 'Passphrase is incorrect' },
            { render: NotificationMessageProbe },
        );

        expect(screen.getByTestId('notification-view')).toHaveTextContent(
            `${prefix}: Passphrase doesn't match this wallet`,
        );
    });

    it('keeps other errors unchanged', () => {
        renderNotification(
            {
                context: 'toast',
                id: 0,
                type: 'sign-tx-error',
                error: 'Unexpected response type: Failure',
            },
            { render: NotificationMessageProbe },
        );

        expect(screen.getByTestId('notification-view')).toHaveTextContent(
            'Transaction signing error: Unexpected response type: Failure',
        );
    });
});

describe('NotificationRenderer plain messages', () => {
    const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';

    const UndoView = ({ action }: NotificationViewProps) => {
        const first = Array.isArray(action) ? action[0] : action;

        return first === undefined ? (
            <div data-testid="notification-view" />
        ) : (
            <button type="button" onClick={first.onClick}>
                <Translation id={first.label} />
            </button>
        );
    };

    const renderPlainMessage = (
        payload: Partial<Extract<LocalizedNotificationEntry, { type: 'plain-message' }>>,
    ) => {
        const { services } = createTestCompositionRoot<NotificationTestDeps, MockSuiteState>({
            preloadedState: mockInitialAppState,
            serializableCheck: { ignoredActions: [] },
            services: () => ({ analytics }),
        });

        renderWithProviders(
            { ...services, networks: { networkIcon } },
            <NotificationRenderer
                render={UndoView}
                notification={{
                    context: 'toast',
                    id: 0,
                    type: 'plain-message',
                    translationKey: 'TR_NS_TOKEN_HIDDEN',
                    ...payload,
                }}
            />,
        );

        return services.store;
    };

    it('offers no undo for a plain confirmation', () => {
        renderPlainMessage({});

        expect(screen.queryByText('Undo')).not.toBeInTheDocument();
    });

    it('takes a hidden token back when Undo is pressed', () => {
        const store = renderPlainMessage({
            undo: { kind: 'show-token', networkSymbol: ethSymbol, contractAddress: USDC },
        });

        fireEvent.click(screen.getByText('Undo'));

        expect(store.getActions()).toEqual([
            tokenDefinitionsActions.setTokenStatus({
                symbol: ethSymbol,
                contractAddress: USDC,
                status: TokenManagementAction.SHOW,
                type: DefinitionType.COIN,
            }),
            notificationsActions.close(0),
        ]);
    });

    it('offers no undo once the toast was closed', () => {
        renderPlainMessage({
            closed: true,
            undo: { kind: 'show-token', networkSymbol: ethSymbol, contractAddress: USDC },
        });

        expect(screen.queryByText('Undo')).not.toBeInTheDocument();
    });

    it('offers no account undo without a wallet on screen', () => {
        renderPlainMessage({ undo: { kind: 'unarchive-multichain-account', accountIndex: 1 } });

        expect(screen.queryByText('Undo')).not.toBeInTheDocument();
    });
});
