import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { DEFAULT_BLOCKCHAIN } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { AccountBanners } from './AccountBanners';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const XLM = asNetworkSymbol('xlm');
const POL = asNetworkSymbol('pol');

const RESERVE_BANNER = '@wallet/account-banner/reserve';
const BACKEND_BANNER = '@wallet/account-banner/backend-disconnected';

const intl = createIntl({ locale: 'en' });
const evmTitleMessage: MessageDescriptor = messages.TR_EVM_EXPLANATION_TITLE;

type RenderParams = {
    account: Account;
    isBackendConnected?: boolean;
};

// The account page of both variants of the assets-first experiment renders these banners.
const renderAccountBanners = ({ account, isBackendConnected = true }: RenderParams) => {
    const initialState: MockSuiteState = {
        ...mockInitialAppState,
        networks: mockNetworksState([account.symbol]),
        device: {
            ...mockInitialAppState.device,
            selectedDevice: mockSuiteDevice({ state: { staticSessionId: account.deviceState } }),
        },
        wallet: {
            ...mockInitialAppState.wallet,
            accounts: [account],
            selectedAccount: {
                status: 'loaded',
                account,
                network: getNetwork(account.symbol),
            } as MockSuiteState['wallet']['selectedAccount'],
            blockchain: {
                [account.symbol]: { ...DEFAULT_BLOCKCHAIN, connected: isBackendConnected },
            },
        },
    };
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: initialState,
    });

    renderWithProviders(
        { ...services, networks: { networkIcon: mockNetworkIcon() } },
        <AccountBanners account={account} />,
    );
};

describe('AccountBanners on the account page', () => {
    it('warns about a balance below the reserve, with no account name over it', () => {
        // The Stellar mock's reserve is 100 base units.
        renderAccountBanners({ account: mockWalletAccount({ symbol: XLM, balance: '50' }) });

        const banner = screen.getByTestId(RESERVE_BANNER);

        expect(banner).not.toHaveTextContent(/#1/);
    });

    it('says nothing about the reserve once the balance covers it', () => {
        renderAccountBanners({ account: mockWalletAccount({ symbol: XLM, balance: '500' }) });

        expect(screen.queryByTestId(RESERVE_BANNER)).not.toBeInTheDocument();
    });

    it('reports the backend of the account when it is disconnected', () => {
        renderAccountBanners({
            account: mockWalletAccount({ symbol: XLM, balance: '500' }),
            isBackendConnected: false,
        });

        expect(screen.getByTestId(BACKEND_BANNER)).toBeInTheDocument();
    });

    it('explains an EVM network other than Ethereum', () => {
        renderAccountBanners({ account: mockWalletAccount({ symbol: POL }) });

        expect(
            screen.getByText(
                intl.formatMessage(evmTitleMessage, { network: getNetwork(POL).name }),
            ),
        ).toBeInTheDocument();
    });
});
