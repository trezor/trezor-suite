import '@suite-common/test-utils/globalOverrides';

import { type ReactNode } from 'react';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { createRouterStateMockForRoute, mockSuiteRouterHistory } from '@suite/router/mocks';
import { ExperimentId, messageSystemInitialState } from '@suite-common/message-system';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { PageName } from './PageName';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';

jest.mock('@suite/labeling', () => ({
    Labeling: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

const ETH = asNetworkSymbol('eth');
const BTC = asNetworkSymbol('btc');

const ethAccount = mockWalletAccount({
    symbol: ETH,
    descriptor: asAccountDescriptor('0x73d0385F4d8E00C5e6504C6030F47BF6212736A8'),
});

const mockAccountAddress = (path: string, address: string, transfers: number) => ({
    path,
    address,
    transfers,
    balance: '0',
    sent: '0',
    received: '0',
});

const btcAccount = mockWalletAccount({
    symbol: BTC,
    descriptor: asAccountDescriptor('zpubTestDescriptor'),
    path: "m/84'/0'/0'",
    addresses: {
        change: [],
        used: [
            mockAccountAddress("m/84'/0'/0'/0/0", 'bc1qannfxke2tfd4l7vhepehpvt05y83v3qsf6nfkk', 1),
        ],
        unused: [
            mockAccountAddress("m/84'/0'/0'/0/1", 'bc1qktmhrsmsenepnnfst8x6j27l0uqv7ggrg8x38q', 0),
            mockAccountAddress("m/84'/0'/0'/0/2", 'bc1qhe8l2f4l0ft2h4g4vq2v3fnqqmhzqgxw5hd8vc', 0),
        ],
    },
});

const ASSET_FIRST_HOME = {
    ...messageSystemInitialState,
    config: {
        version: 1,
        timestamp: '2026-01-01T00:00:00Z',
        sequence: 1,
        actions: [],
        experiments: [
            {
                conditions: [],
                experiment: {
                    id: ExperimentId.assetFirstHomeTable,
                    groups: [{ variant: 'B', percentage: 100 }],
                },
            },
        ],
    },
    validExperiments: [ExperimentId.assetFirstHomeTable],
} as MockSuiteState['messageSystem'];

type RenderPageNameParams = {
    routeName: 'wallet-index' | 'wallet-details' | 'history-index';
    isAssetFirstHome: boolean;
    account?: Account;
};

const renderPageName = ({
    routeName,
    isAssetFirstHome,
    account = ethAccount,
}: RenderPageNameParams) => {
    const { services } = createTestCompositionRoot<
        { services: SuiteRouterHistoryDep },
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            analytics: { ...mockInitialAppState.analytics, instanceId: 'test-instance-id' },
            messageSystem: isAssetFirstHome ? ASSET_FIRST_HOME : messageSystemInitialState,
            networks: mockNetworksState([account.symbol]),
            metadata: {
                ...mockInitialAppState.metadata,
                providers: [],
                selectedProvider: { labels: '', passwords: '' },
            },
            router: createRouterStateMockForRoute(routeName),
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: [account],
                selectedAccount: {
                    status: 'loaded',
                    account,
                } as MockSuiteState['wallet']['selectedAccount'],
            },
        },
        services: () => ({ suiteRouterHistory: mockSuiteRouterHistory() }),
    });

    renderWithProviders(
        { ...services, networks: { networkIcon: mockNetworkIcon() } },
        <PageName />,
    );
};

describe('the name of the History page', () => {
    it('is History, also while an account stays selected', () => {
        renderPageName({ routeName: 'history-index', isAssetFirstHome: true });

        expect(screen.getByText(messages.TR_HISTORY.defaultMessage)).toBeInTheDocument();
        expect(screen.queryByTestId('@wallet/account/address')).not.toBeInTheDocument();
    });
});

describe('the address in the header of an account page', () => {
    it('is shown shortened on the overview with the asset-first Home', () => {
        renderPageName({ routeName: 'wallet-index', isAssetFirstHome: true });

        expect(screen.getByTestId('@wallet/account/address')).toHaveTextContent(
            '0x 73d0 385F ... 2127 36A8',
        );
    });

    it('is the next fresh receive address for a UTXO account', () => {
        renderPageName({ routeName: 'wallet-index', isAssetFirstHome: true, account: btcAccount });

        expect(screen.getByTestId('@wallet/account/address')).toHaveTextContent(
            'bc1q ktmh ... g8x3 8q',
        );
    });

    it('is left out on the other tabs of the account', () => {
        renderPageName({ routeName: 'wallet-details', isAssetFirstHome: true });

        expect(screen.queryByTestId('@wallet/account/address')).not.toBeInTheDocument();
    });

    it('is left out on the overview while the classic Home is shown', () => {
        renderPageName({ routeName: 'wallet-index', isAssetFirstHome: false });

        expect(screen.queryByTestId('@wallet/account/address')).not.toBeInTheDocument();
    });
});
