import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen, within } from '@testing-library/react';

import { initialState as selectedAccountInitialState } from '@suite/account';
import { messages } from '@suite/intl';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { DEFAULT_BLOCKCHAIN } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { AssetDetailAccountBanners } from './AssetDetailAccountBanners';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const DEVICE_STATE = '1stTestnetAddress@device_id:0' as StaticSessionId;

const XLM = asNetworkSymbol('xlm');
const ADA = asNetworkSymbol('ada');
const SOL = asNetworkSymbol('sol');
const ETH = asNetworkSymbol('eth');
const POL = asNetworkSymbol('pol');

const RESERVE_BANNER = '@wallet/account-banner/reserve';
const IMPORTED_BANNER = '@wallet/account-banner/imported';
const CARDANO_LEGACY_BANNER = '@wallet/account-banner/cardano-legacy';
const BACKEND_BANNER = '@wallet/account-banner/backend-disconnected';

const intl = createIntl({ locale: 'en' });
const accountLabelMessage: MessageDescriptor = messages.LABELING_ACCOUNT;
const stellarHistoryMessage: MessageDescriptor = messages.TR_STELLAR_LIMIT_HISTORY_TITLE;
const solanaHistoryMessage: MessageDescriptor = messages.TR_SOLANA_LIMIT_HISTORY_TITLE;
const evmTitleMessage: MessageDescriptor = messages.TR_EVM_EXPLANATION_TITLE;
const passphraseDisabledMessage: MessageDescriptor = messages.TR_ACCOUNT_PASSPHRASE_DISABLED;

const getAccountLabel = ({ symbol, index }: Pick<Account, 'symbol' | 'index'>) =>
    intl.formatMessage(accountLabelMessage, {
        networkName: getNetwork(symbol).name,
        index: index + 1,
    });

type MockAccountParams = Pick<Account, 'index' | 'balance'> & Partial<Account>;

// The Stellar mock's reserve is 100 base units.
const mockStellarAccount = ({ index, balance, ...rest }: MockAccountParams) =>
    mockWalletAccount({
        symbol: XLM,
        descriptor: asAccountDescriptor(`xlm${index}`),
        deviceState: DEVICE_STATE,
        index,
        balance,
        formattedBalance: balance,
        ...rest,
    });

const mockCardanoAccount = ({ index, balance, ...rest }: MockAccountParams) =>
    mockWalletAccount({
        symbol: ADA,
        descriptor: asAccountDescriptor(`ada${index}${rest.accountType ?? 'normal'}`),
        deviceState: DEVICE_STATE,
        index,
        balance,
        formattedBalance: balance,
        ...rest,
    });

// One funded account of the network, for a banner that depends on the network or the device only.
const mockFundedAccount = (symbol: NetworkSymbol, rest: Partial<Account> = {}) =>
    mockWalletAccount({
        symbol,
        deviceState: DEVICE_STATE,
        balance: '1000',
        formattedBalance: '1000',
        ...rest,
    });

type RenderParams = {
    symbol: NetworkSymbol;
    accounts: Account[];
    isBackendConnected?: boolean;
    device?: TrezorDevice;
};

const renderBanners = ({
    symbol,
    accounts,
    isBackendConnected = true,
    device = mockSuiteDevice({ state: { staticSessionId: DEVICE_STATE } }),
}: RenderParams) => {
    const initialState: MockSuiteState = {
        ...mockInitialAppState,
        networks: mockNetworksState([symbol]),
        metadata: {
            ...mockInitialAppState.metadata,
            providers: [],
            selectedProvider: { labels: '', passwords: '' },
        },
        device: {
            ...mockInitialAppState.device,
            selectedDevice: device,
        },
        wallet: {
            ...mockInitialAppState.wallet,
            selectedAccount: selectedAccountInitialState,
            accounts,
            blockchain: { [symbol]: { ...DEFAULT_BLOCKCHAIN, connected: isBackendConnected } },
            settings: { ...mockInitialAppState.wallet.settings, enabledNetworks: [symbol] },
        },
    };
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: initialState,
    });

    renderWithProviders(
        { ...services, networks: { networkIcon: mockNetworkIcon() } },
        <AssetDetailAccountBanners networkSymbol={symbol} />,
    );
};

describe('AssetDetailAccountBanners', () => {
    it('warns about each account below the reserve, named, but not an empty one', () => {
        const belowReserve = mockStellarAccount({ index: 1, balance: '50' });
        renderBanners({
            symbol: XLM,
            accounts: [
                mockStellarAccount({ index: 0, balance: '0' }),
                belowReserve,
                mockStellarAccount({ index: 2, balance: '500' }),
            ],
        });

        // A second banner would make `getByTestId` throw.
        expect(
            within(screen.getByTestId(RESERVE_BANNER)).getByText(getAccountLabel(belowReserve)),
        ).toBeInTheDocument();
    });

    it('mentions a watch-only account only when it holds some of the asset', () => {
        renderBanners({
            symbol: XLM,
            accounts: [
                mockStellarAccount({ index: 0, balance: '500' }),
                mockStellarAccount({
                    index: 1,
                    balance: '0',
                    imported: true,
                    accountType: 'imported',
                }),
            ],
        });

        expect(screen.queryByTestId(IMPORTED_BANNER)).not.toBeInTheDocument();
    });

    it('mentions a watch-only account holding the asset', () => {
        renderBanners({
            symbol: XLM,
            accounts: [
                mockStellarAccount({
                    index: 0,
                    balance: '500',
                    imported: true,
                    accountType: 'imported',
                }),
            ],
        });

        expect(screen.getByTestId(IMPORTED_BANNER)).toBeInTheDocument();
    });

    it('lists the legacy Cardano accounts that still hold ADA', () => {
        const holdingLegacyAccounts = [
            mockCardanoAccount({ index: 1, balance: '1000', accountType: 'legacy' }),
            mockCardanoAccount({ index: 2, balance: '1000', accountType: 'legacy' }),
        ];
        const emptyLegacyAccount = mockCardanoAccount({
            index: 3,
            balance: '0',
            accountType: 'legacy',
        });
        renderBanners({
            symbol: ADA,
            accounts: [
                mockCardanoAccount({ index: 0, balance: '1000' }),
                ...holdingLegacyAccounts,
                emptyLegacyAccount,
            ],
        });

        const banner = screen.getByTestId(CARDANO_LEGACY_BANNER);

        holdingLegacyAccounts.forEach(account =>
            expect(banner).toHaveTextContent(getAccountLabel(account)),
        );
        expect(banner).not.toHaveTextContent(getAccountLabel(emptyLegacyAccount));
    });

    it('reports a dead backend once for accounts that share it', () => {
        renderBanners({
            symbol: XLM,
            isBackendConnected: false,
            accounts: [
                mockStellarAccount({ index: 0, balance: '500' }),
                mockStellarAccount({ index: 1, balance: '500' }),
            ],
        });

        expect(screen.getAllByTestId(BACKEND_BANNER)).toHaveLength(1);
    });

    it.each([
        { symbol: XLM, isShown: true },
        { symbol: ADA, isShown: false },
    ])('says the history is limited to 12 months on Stellar: $symbol', ({ symbol, isShown }) => {
        renderBanners({ symbol, accounts: [mockFundedAccount(symbol)] });

        expect(screen.queryAllByText(intl.formatMessage(stellarHistoryMessage))).toHaveLength(
            isShown ? 1 : 0,
        );
    });

    it.each([
        { transactionCount: 101, isShown: true },
        { transactionCount: 100, isShown: false },
    ])(
        'says only 100 Solana transactions are listed for an account with $transactionCount',
        ({ transactionCount, isShown }) => {
            renderBanners({
                symbol: SOL,
                accounts: [
                    mockFundedAccount(SOL, {
                        history: { total: transactionCount, tokens: 0, unconfirmed: 0 },
                    }),
                ],
            });

            expect(screen.queryAllByText(intl.formatMessage(solanaHistoryMessage))).toHaveLength(
                isShown ? 1 : 0,
            );
        },
    );

    it.each([
        { symbol: POL, isShown: true },
        { symbol: ETH, isShown: false },
    ])('explains an EVM network that is not Ethereum itself: $symbol', ({ symbol, isShown }) => {
        renderBanners({ symbol, accounts: [mockFundedAccount(symbol)] });

        expect(
            screen.queryAllByText(
                intl.formatMessage(evmTitleMessage, { network: getNetwork(symbol).name }),
            ),
        ).toHaveLength(isShown ? 1 : 0);
    });

    it.each([
        { hasPassphraseProtection: false, isShown: true },
        { hasPassphraseProtection: true, isShown: false },
    ])(
        'offers to enable passphrase on an unusable device with passphrase $hasPassphraseProtection',
        ({ hasPassphraseProtection, isShown }) => {
            renderBanners({
                symbol: ETH,
                accounts: [mockFundedAccount(ETH)],
                device: mockSuiteDevice(
                    {
                        state: { staticSessionId: DEVICE_STATE },
                        connected: true,
                        available: false,
                    },
                    { passphrase_protection: hasPassphraseProtection },
                ),
            });

            expect(
                screen.queryAllByText(intl.formatMessage(passphraseDisabledMessage)),
            ).toHaveLength(isShown ? 1 : 0);
        },
    );
});
