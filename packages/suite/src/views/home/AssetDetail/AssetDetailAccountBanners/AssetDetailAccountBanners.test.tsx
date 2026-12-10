import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen, within } from '@testing-library/react';

import { initialState as selectedAccountInitialState } from '@suite/account';
import { messages } from '@suite/intl';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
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

const RESERVE_BANNER = '@wallet/account-banner/reserve';
const IMPORTED_BANNER = '@wallet/account-banner/imported';
const CARDANO_LEGACY_BANNER = '@wallet/account-banner/cardano-legacy';
const BACKEND_BANNER = '@wallet/account-banner/backend-disconnected';

const intl = createIntl({ locale: 'en' });
const accountLabelMessage: MessageDescriptor = messages.LABELING_ACCOUNT;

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

type RenderParams = {
    symbol: NetworkSymbol;
    accounts: Account[];
    isBackendConnected?: boolean;
};

const renderBanners = ({ symbol, accounts, isBackendConnected = true }: RenderParams) => {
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
            selectedDevice: mockSuiteDevice({ state: { staticSessionId: DEVICE_STATE } }),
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
});
