import { type ReactNode } from 'react';

import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import {
    RootStackRoutes,
    type SendStackParamList,
    SendStackRoutes,
} from '@suite-native/navigation';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { SendAccountsScreen } from './SendAccountsScreen';

const mockNavigate = jest.fn();
const mockAccountsListWithFilter = jest.fn();
const mockAssetAccountsListWithSearch = jest.fn();
const mockTokenContract = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;
const mockNetworkSymbol = asNetworkSymbol('eth');
const account: Account = mockWalletAccount({
    symbol: mockNetworkSymbol,
    descriptor: asAccountDescriptor('ethdefault'),
});

let mockRouteParams: SendStackParamList[SendStackRoutes.SendAccounts];

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: mockNavigate }),
    useRoute: () => ({ params: mockRouteParams }),
}));

// Screen reads banner state the light store does not carry; the chrome is not under test.
jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    Screen: ({ children }: { children: ReactNode }) => children,
}));

// The lists themselves are covered by their own selector and row tests; here they only hand back
// the props they were given and the account the user picked.
jest.mock('@suite-native/accounts', () => ({
    AccountsListWithFilter: (props: object) => {
        mockAccountsListWithFilter(props);

        return null;
    },
}));

jest.mock('@suite-native/assets', () => ({
    AssetAccountsListWithSearch: (props: object) => {
        mockAssetAccountsListWithSearch(props);

        return null;
    },
}));

const selectFromList = (listMock: jest.Mock, hasAnyKnownTokens: boolean) => {
    const { onSelectAccount } = listMock.mock.calls[0][0];

    onSelectAccount({ account, hasAnyKnownTokens });
};

const renderScreen = () =>
    renderWithStoreProvider(<SendAccountsScreen />, {
        services: { analytics: mockNativeAnalytics() },
    });

describe('SendAccountsScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockRouteParams = undefined;
    });

    it('renders the account-first list with network filtering when no asset is preselected', async () => {
        await renderScreen();

        expect(mockAccountsListWithFilter).toHaveBeenCalledWith(
            expect.objectContaining({ networkFilterType: 'send' }),
        );
        expect(mockAssetAccountsListWithSearch).not.toHaveBeenCalled();
    });

    it('asks which asset to send once the account holds tokens', async () => {
        await renderScreen();

        selectFromList(mockAccountsListWithFilter, true);

        expect(mockNavigate).toHaveBeenCalledWith(RootStackRoutes.AccountOverview, {
            accountKey: account.key,
            flowType: 'send',
        });
    });

    it('renders the asset-first send list and skips the asset question for a preselected token', async () => {
        mockRouteParams = {
            asset: { networkSymbol: mockNetworkSymbol, tokenContract: mockTokenContract },
        };

        await renderScreen();

        expect(mockAssetAccountsListWithSearch).toHaveBeenCalledWith(
            expect.objectContaining({
                networkSymbol: mockNetworkSymbol,
                contractAddress: mockTokenContract,
                isSendFlow: true,
            }),
        );
        expect(mockAccountsListWithFilter).not.toHaveBeenCalled();

        selectFromList(mockAssetAccountsListWithSearch, true);

        expect(mockNavigate).toHaveBeenCalledWith(SendStackRoutes.SendOutputs, {
            accountKey: account.key,
            tokenContract: mockTokenContract,
        });
    });

    it('renders the asset-first send list for a preselected native token without a contract', async () => {
        mockRouteParams = { asset: { networkSymbol: mockNetworkSymbol } };

        await renderScreen();

        expect(mockAssetAccountsListWithSearch).toHaveBeenCalledWith(
            expect.objectContaining({
                networkSymbol: mockNetworkSymbol,
                contractAddress: undefined,
                isSendFlow: true,
            }),
        );
        expect(mockAccountsListWithFilter).not.toHaveBeenCalled();

        selectFromList(mockAssetAccountsListWithSearch, true);

        expect(mockNavigate).toHaveBeenCalledWith(SendStackRoutes.SendOutputs, {
            accountKey: account.key,
            tokenContract: undefined,
        });
    });
});
